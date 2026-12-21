import { useNavigate, useParams } from "react-router";
import { useCallback, useEffect, useState } from "react";
import StepWizard from "../components/Present Page/StepWizard";
import ValidateLocation from "../components/Present Page/ValidateLocation";
import ValidateSelfie from "../components/Present Page/ValidateSelfie";
import ConfirmPresent from "../components/Present Page/ConfirmPresent";
import TopNavbar from "../components/Client Page/TopNavbar";
import Skeleton from "../components/Skeleton";
import {
  FaStar,
  FaRegStar,
  FaTriangleExclamation,
  FaCircleInfo,
} from "react-icons/fa6";
import { FiRefreshCw } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import type { GpsSample, ValidatedLocation } from "../utils/GeoLocation";
import { preloadFaceDetector } from "../utils/FaceDetection";
import {
  getAbsenSesi,
  getAttRecords,
  getJadwal,
  getStatus,
} from "../utils/api/Attendence";
import { getTodayLeave } from "../utils/api/Leave";
import { getCachedSharedQuery, seedSharedQuery } from "../hooks/useSharedQuery";
import type { SessionRecord } from "../hooks/useOpenSession";
import useSessionShift from "../hooks/useSessionShift";
import { GetTodayKey, isSesiTerlupakan } from "../utils/DateUtils";

type GuardStatus = {
  key: string;
  riwayat: SessionRecord[];
  riwayatOk: boolean;
  hasMasukNonDokter: boolean;
  statusOk: boolean;
  hasSchedule: boolean;
  jadwalOk: boolean;
  hasLeave: boolean;
  leaveOk: boolean;
};

type StatusRes = {
  sukses?: boolean;
  absen_masuk?: { waktu: string; status: string } | null;
  absen_pulang?: { waktu: string } | null;
};

type JadwalRes = {
  sukses?: boolean;
  shift?: {
    id: number;
    kategori: string;
    jam_masuk: string;
    jam_pulang: string;
  } | null;
};

type TodayLeaveRes = {
  sukses?: boolean;
  hasLeave?: boolean;
};

type RiwayatRes = {
  sukses?: boolean;
  riwayat?: SessionRecord[];
};

type PendingData = {
  latitude: number;
  longitude: number;
  accuracy: number;
  distance: number;
  capturedAt: number;
  samples: GpsSample[];
  suspiciousReasons: string[];
  image: string | null;
};

type HasilAbsen = {
  sukses: boolean;
  pesan: string;
  jenis?: string;
  status?: string;
  menit?: number;
  bintang?: number;
  anomali?: boolean;
  anomali_berat?: boolean;
};

const steps: string[] = ["Lokasi", "Selfie", "Konfirmasi"];

function BintangSukses({ nilai }: { nilai?: number }) {
  if (nilai === undefined) return null;
  const bulat = Math.round(nilai);
  return (
    <span className="flex gap-1 text-amber-400 text-2xl">
      {[1, 2, 3, 4, 5].map((i) =>
        i <= bulat ? <FaStar key={i} /> : <FaRegStar key={i} />,
      )}
    </span>
  );
}

export default function PresentPage() {
  const { type } = useParams();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [hasil, setHasil] = useState<HasilAbsen | null>(null);
  const [pendingData, setPendingData] = useState<PendingData>({
    latitude: 0,
    longitude: 0,
    accuracy: 0,
    distance: 0,
    capturedAt: 0,
    samples: [],
    suspiciousReasons: [],
    image: null,
  });
  const [absenNonce, setAbsenNonce] = useState<string | null>(null);
  const { isDokter } = useAuth();
  const [guardRetryKey, setGuardRetryKey] = useState(0);

  const isValidType = type === "masuk" || type === "pulang";
  const checkKey = `${type ?? ""}:${isDokter ? "1" : "0"}:${guardRetryKey}`;

  // Gunakan cache dashboard segar (<= 60 detik) agar masuk ke /present/masuk atau
  // /present/pulang langsung siap tanpa 4 round-trip tambahan di jaringan lambat.
  const [guardStatus, setGuardStatus] = useState<GuardStatus | null>(() => {
    if (!isValidType) return null;
    const cachedRiwayat = getCachedSharedQuery<RiwayatRes>("riwayat", 60_000);
    const cachedLeave = getCachedSharedQuery<TodayLeaveRes>(
      "izin_today",
      60_000,
    );
    const cachedStatus = isDokter
      ? ({ sukses: true } as StatusRes)
      : getCachedSharedQuery<StatusRes>("status", 60_000);
    const cachedJadwal = isDokter
      ? ({ sukses: true, shift: null } as JadwalRes)
      : getCachedSharedQuery<JadwalRes>("jadwal", 60_000);

    if (
      cachedRiwayat?.sukses &&
      cachedLeave?.sukses &&
      cachedStatus?.sukses &&
      cachedJadwal?.sukses
    ) {
      return {
        key: `${type ?? ""}:${isDokter ? "1" : "0"}:0`,
        riwayat: cachedRiwayat.riwayat ?? [],
        riwayatOk: true,
        hasMasukNonDokter: !!cachedStatus.absen_masuk,
        statusOk: true,
        hasSchedule: isDokter ? true : Boolean(cachedJadwal.shift),
        jadwalOk: true,
        hasLeave: !!cachedLeave.hasLeave,
        leaveOk: true,
      };
    }
    return null;
  });

  // Periksa status absensi terbaru agar URL /present/masuk atau /present/pulang
  // tidak bisa diakses bila belum ada jadwal, sudah absen, belum absen masuk, atau sedang izin/cuti.
  useEffect(() => {
    if (!isValidType || currentStep >= 3) return;
    if (guardStatus?.key === checkKey) return;

    let aktif = true;
    const cachedRiwayat = getCachedSharedQuery<RiwayatRes>("riwayat", 60_000);
    const cachedStatus = getCachedSharedQuery<StatusRes>("status", 60_000);
    const cachedJadwal = getCachedSharedQuery<JadwalRes>("jadwal", 60_000);
    const cachedLeave = getCachedSharedQuery<TodayLeaveRes>(
      "izin_today",
      60_000,
    );

    Promise.all([
      cachedRiwayat?.sukses
        ? Promise.resolve(cachedRiwayat)
        : (getAttRecords()
            .then((r) => {
              if (r?.sukses) seedSharedQuery("riwayat", r);
              return r;
            })
            .catch(() => null) as Promise<RiwayatRes | null>),
      !isDokter
        ? cachedStatus?.sukses
          ? Promise.resolve(cachedStatus)
          : (getStatus()
              .then((r) => {
                if (r?.sukses) seedSharedQuery("status", r);
                return r;
              })
              .catch(() => null) as Promise<StatusRes | null>)
        : Promise.resolve({ sukses: true } as StatusRes),
      !isDokter
        ? cachedJadwal?.sukses
          ? Promise.resolve(cachedJadwal)
          : (getJadwal()
              .then((r) => {
                if (r?.sukses) seedSharedQuery("jadwal", r);
                return r;
              })
              .catch(() => null) as Promise<JadwalRes | null>)
        : Promise.resolve({ sukses: true, shift: null } as JadwalRes),
      cachedLeave?.sukses
        ? Promise.resolve(cachedLeave)
        : (getTodayLeave()
            .then((r) => {
              if (r?.sukses) seedSharedQuery("izin_today", r);
              return r;
            })
            .catch(() => null) as Promise<TodayLeaveRes | null>),
    ]).then(([riwayatRes, statusRes, jadwalRes, leaveRes]) => {
      if (!aktif) return;
      setGuardStatus({
        key: checkKey,
        riwayat: riwayatRes?.riwayat ?? [],
        riwayatOk: Boolean(riwayatRes?.sukses),
        hasMasukNonDokter: !!statusRes?.absen_masuk,
        statusOk: isDokter ? true : Boolean(statusRes?.sukses),
        hasSchedule: isDokter ? true : Boolean(jadwalRes?.shift),
        jadwalOk: isDokter ? true : Boolean(jadwalRes?.sukses),
        hasLeave: !!leaveRes?.hasLeave,
        leaveOk: Boolean(leaveRes?.sukses),
      });
    });

    return () => {
      aktif = false;
    };
  }, [checkKey, currentStep, guardStatus?.key, isDokter, isValidType]);

  const guardReady = isValidType && guardStatus?.key === checkKey;
  const openSession = guardReady
    ? (guardStatus.riwayat.find((r) => r.jam_pulang == null) ?? null)
    : null;
  const crossDay = !!openSession && openSession.tanggal < GetTodayKey();
  const { shift: sessionShift, loading: loadingSessionShift } = useSessionShift(
    openSession,
    guardReady && !isDokter && crossDay,
  );

  const sesiTerlupakan =
    guardReady &&
    !isDokter &&
    !loadingSessionShift &&
    isSesiTerlupakan(openSession, sessionShift);

  const stillChecking =
    !isValidType || !guardReady || (!isDokter && crossDay && loadingSessionShift);

  const adaSesiTerbuka = !!openSession;
  const hasLeave = guardReady ? guardStatus.hasLeave : false;
  const hasSchedule = guardReady ? guardStatus.hasSchedule : false;
  const allChecksOk =
    guardReady &&
    guardStatus.riwayatOk &&
    guardStatus.statusOk &&
    guardStatus.jadwalOk &&
    guardStatus.leaveOk;
  const hasMasuk =
    openSession && !sesiTerlupakan
      ? true
      : isDokter
        ? guardReady &&
          guardStatus.riwayat.some(
            (r) => r.tanggal === GetTodayKey() || r.jam_pulang == null,
          )
        : guardReady && guardStatus.hasMasukNonDokter;

  const bolehAkses =
    !stillChecking && allChecksOk
      ? type === "masuk"
        ? !hasLeave &&
          !(adaSesiTerbuka && !sesiTerlupakan) &&
          (isDokter || (hasSchedule && !hasMasuk))
        : !hasLeave && adaSesiTerbuka && !sesiTerlupakan
      : false;

  const guardNetworkError = !stillChecking && guardReady && !allChecksOk;

  useEffect(() => {
    if (currentStep >= 3) return;
    // Jangan usir pengguna kembali ke beranda bila kegagalan disebabkan jaringan lambat;
    // tampilkan layar Coba Lagi agar pengguna bisa melanjutkan absensi.
    if (guardNetworkError) return;
    if (!isValidType || (!stillChecking && !bolehAkses)) {
      navigate("/", { replace: true });
    }
  }, [bolehAkses, currentStep, guardNetworkError, isValidType, navigate, stillChecking]);

  const fetchFreshNonce = useCallback(async (): Promise<string | null> => {
    try {
      const res = await getAbsenSesi();
      if (res.sukses && res.nonce) {
        setAbsenNonce(res.nonce);
        return res.nonce;
      }
    } catch {
      // Abaikan: backend menerima absensi dalam mode non-blocking bila sesi gagal diambil
    }
    return null;
  }, []);

  // Muat model deteksi wajah + ambil nonce sesi absen di latar belakang sejak Step 0
  useEffect(() => {
    if (!stillChecking && bolehAkses) {
      preloadFaceDetector();
      let aktif = true;
      getAbsenSesi()
        .then((res) => {
          if (aktif && res.sukses && res.nonce) {
            setAbsenNonce(res.nonce);
          }
        })
        .catch(() => {});
      return () => {
        aktif = false;
      };
    }
  }, [bolehAkses, stillChecking]);

  if (currentStep < 3 && guardNetworkError) {
    return (
      <div>
        <TopNavbar />
        <section className="p-4">
          <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <FaTriangleExclamation className="text-xl" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Koneksi Jaringan Lambat
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-gray-600">
                Gagal memeriksa status jadwal absensi karena sinyal tidak
                stabil. Silakan coba lagi tanpa mengulang dari beranda.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate("/", { replace: true })}
                className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 active:scale-[0.96]">
                Beranda
              </button>
              <button
                type="button"
                onClick={() => setGuardRetryKey((n) => n + 1)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 active:scale-[0.96]">
                <FiRefreshCw size={15} />
                <span>Coba Lagi</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (currentStep < 3 && (stillChecking || !bolehAkses)) {
    return (
      <div>
        <TopNavbar />
        <section className="bg-white border-b border-gray-200 px-4 py-3 flex flex-col items-center gap-3">
          <Skeleton className="h-5 w-32 rounded-md" />
          <div className="flex w-full max-w-sm items-center justify-between gap-2">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-1 flex-1 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-1 flex-1 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </section>
        <section className="p-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-4 w-2/3 rounded-md" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <TopNavbar />
      {/* steps wizard */}
      <section className="bg-white border-b border-gray-300 px-4 py-3 flex flex-col gap-3">
        <h1 className="text-lg font-bold text-center capitalize">
          Absen {type}
        </h1>
        <div className="w-full">
          <StepWizard currentStep={currentStep} steps={steps} />
        </div>
      </section>

      {/* step part */}
      <section className="p-4">
        {currentStep === 0 && (
          <ValidateLocation
            setCurrentStep={setCurrentStep}
            onNext={(loc: ValidatedLocation, distance: number) =>
              setPendingData((prev) => ({
                ...prev,
                latitude: loc.lat,
                longitude: loc.lng,
                accuracy: loc.accuracy,
                capturedAt: loc.capturedAt,
                samples: loc.samples,
                suspiciousReasons: loc.suspiciousReasons,
                distance,
              }))
            }
          />
        )}
        {currentStep === 1 && (
          <ValidateSelfie
            setCurrentStep={setCurrentStep}
            locationMeta={{
              latitude: pendingData.latitude,
              longitude: pendingData.longitude,
              accuracy: pendingData.accuracy,
            }}
            onNext={(image) => setPendingData((prev) => ({ ...prev, image }))}
          />
        )}
        {currentStep === 2 && (
          <ConfirmPresent
            setCurrentStep={setCurrentStep}
            onSuccess={(res) => setHasil(res)}
            nonce={absenNonce}
            onEnsureNonce={fetchFreshNonce}
            data={pendingData}
          />
        )}
        {currentStep === 3 && (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl bg-white p-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <svg
                className="h-8 w-8 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-green-700">
              Absen Berhasil!
            </h2>
            {hasil?.jenis === "telat" && (
              <div className="flex w-full items-center gap-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-800">
                <FaTriangleExclamation className="shrink-0 text-amber-600" />
                <span>
                  Anda terlambat <strong>{hasil.menit}</strong> menit
                </span>
              </div>
            )}
            {hasil?.jenis === "awal" && (
              <div className="flex w-full items-center gap-3 rounded-xl bg-blue-100 px-4 py-3 text-sm font-medium text-blue-800">
                <FaCircleInfo className="shrink-0 text-blue-600" />
                <span>
                  Anda pulang lebih awal <strong>{hasil.menit}</strong> menit
                </span>
              </div>
            )}
            {hasil?.anomali && (
              <div
                className={`flex w-full items-start gap-3 rounded-xl px-4 py-3 text-xs sm:text-sm font-medium ${
                  hasil.anomali_berat
                    ? "bg-red-50 border border-red-200 text-red-800"
                    : "bg-amber-50 border border-amber-200 text-amber-800"
                }`}>
                <FaTriangleExclamation
                  className={`shrink-0 mt-0.5 ${
                    hasil.anomali_berat ? "text-red-600" : "text-amber-600"
                  }`}
                />
                <span>
                  {hasil.anomali_berat
                    ? "Lokasi absen Anda terindikasi anomali berat dan telah dicatat sistem. Pastikan Fake GPS nonaktif dan gunakan GPS asli perangkat."
                    : "Lokasi absen Anda terindikasi anomali lokasi. Pastikan GPS perangkat dalam mode akurasi tinggi."}
                </span>
              </div>
            )}
            {hasil?.pesan && (
              <p className="text-sm text-gray-600 text-center">{hasil.pesan}</p>
            )}
            {!isDokter && (
              <>
                <BintangSukses nilai={hasil?.bintang} />
                <p className="text-xs text-gray-400">
                  {hasil?.bintang !== undefined
                    ? `Bintang ketepatan hari ini: ${hasil.bintang}/5`
                    : "Bintang ketepatan dihitung dari ketepatan waktu masuk & pulang."}
                </p>
              </>
            )}
            {isDokter && (
              <div className="flex items-center gap-3 rounded-xl bg-blue-100 px-4 py-3 text-sm font-medium text-blue-800">
                <FaCircleInfo className="shrink-0 text-blue-600" />
                <span>
                  Anda dapat absen masuk & pulang kembali dalam hari yang sama
                  (absen multi-sesi).
                </span>
              </div>
            )}
            <p className="text-sm text-gray-500">
              Mengalihkan ke halaman utama...
            </p>
            <button
              type="button"
              onClick={() => navigate("/", { replace: true })}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 active:scale-95">
              Kembali ke Beranda
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
