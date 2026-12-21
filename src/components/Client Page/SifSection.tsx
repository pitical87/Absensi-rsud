import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
  BiCalendar,
  BiCalendarEdit,
  BiCalendarWeek,
  BiMessageSquareDetail,
  BiServer,
  BiTimeFive,
} from "react-icons/bi";
import { FaProcedures, FaStethoscope } from "react-icons/fa";
import {
  HiOutlineClipboardList,
  HiOutlineDocumentReport,
  HiOutlineDocumentText,
} from "react-icons/hi";
import { IoPersonOutline, IoSunny } from "react-icons/io5";
import { PiBuildingOfficeFill } from "react-icons/pi";
import {
  getJadwal,
  getJadwalMingguan,
  type JadwalMingguanRes,
} from "../../utils/api/Attendence";
import { GetTomorrowKey } from "../../utils/DateUtils";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router";
import { FaFileCircleCheck } from "react-icons/fa6";
import { getPendingLeavesCount } from "../../utils/api/Leave";
import { getLemburMenungguTotal } from "../../utils/api/Lembur";
import { getPerubahanJadwalMenungguTotal } from "../../utils/api/PerubahanJadwal";
import { getLupaAbsenMenungguTotal } from "../../utils/api/LupaAbsen";
import {
  getRingkasanSimrsDokter,
  type SimrsDokterRingkasanResponse,
} from "../../utils/api/SimrsDokter";
import Skeleton from "../Skeleton";
import { prefetchRoute } from "../../routes/prefetchRoutes";
import useSharedQuery, {
  getCachedSharedQuery,
  getStaleSharedQuery,
  invalidateSharedQuery,
  prefetchSharedQuery,
  seedSharedQuery,
} from "../../hooks/useSharedQuery";
import type { ApprovalTotals } from "../../utils/api/Dashboard";

const RekapBulananModal = lazy(() => import("./RekapBulananModal"));
const RekapLogbookModal = lazy(() => import("./RekapLogbookModal"));
const MappingSimrsModal = lazy(() => import("./MappingSimrsModal"));
const PoliHariIniModal = lazy(() => import("./PoliHariIniModal"));
const PasienRanapModal = lazy(() => import("./PasienRanapModal"));
const KonsultasiMedikModal = lazy(() => import("./KonsultasiMedikModal"));

interface ShiftInfo {
  id: number;
  kategori: string;
  jam_masuk: string;
  jam_pulang: string;
}

type JadwalRes = {
  sukses: boolean;
  shift: ShiftInfo | null;
};

export default function SifSection({
  deferFetch = false,
}: {
  deferFetch?: boolean;
}) {
  const navigate = useNavigate();
  const { user, isDokter, can, bawahan, atasan, hakAkses, lemburAktif } =
    useAuth();
  const [lihatBesok, setLihatBesok] = useState(false);
  const tomorrowKey = GetTomorrowKey();
  const fetchTomorrowSchedule = useCallback(
    () => getJadwalMingguan(tomorrowKey),
    [tomorrowKey],
  );
  const { data: jadwalRes, loading: loadingJadwalApi } =
    useSharedQuery<JadwalRes>("jadwal", getJadwal, { enabled: !deferFetch });
  const { data: jadwalBesokRes, loading: loadingJadwalBesokApi } =
    useSharedQuery<JadwalMingguanRes>(
      `jadwal_besok_${tomorrowKey}`,
      fetchTomorrowSchedule,
      {
        enabled: !deferFetch && !isDokter && lihatBesok,
        ttl: 15 * 60_000,
      },
    );
  const shiftHariIni: ShiftInfo | null = jadwalRes?.sukses
    ? jadwalRes.shift
    : !deferFetch && !loadingJadwalApi && user?.shift
      ? {
          id: user.shift.id,
          kategori: user.shift.kategori,
          jam_masuk: user.shift.jam_masuk,
          jam_pulang: user.shift.jam_pulang,
        }
      : null;
  const shiftBesok: ShiftInfo | null = jadwalBesokRes?.sukses
    ? (jadwalBesokRes.data?.find((d) => d.tanggal === tomorrowKey)?.shift ??
      null)
    : null;
  const shift: ShiftInfo | null = lihatBesok ? shiftBesok : shiftHariIni;
  const loading = lihatBesok
    ? !isDokter && (deferFetch || loadingJadwalBesokApi) && !jadwalBesokRes
    : (deferFetch || loadingJadwalApi) && !jadwalRes;
  const [totalPending, setTotalPending] = useState(0);
  const [totalLemburPending, setTotalLemburPending] = useState(0);
  const [totalJadwalPending, setTotalJadwalPending] = useState(0);
  const [totalLupaAbsenPending, setTotalLupaAbsenPending] = useState(0);
  const [loadingIzin, setLoadingIzin] = useState(true);
  const [loadingLembur, setLoadingLembur] = useState(true);
  const [loadingJadwal, setLoadingJadwal] = useState(true);
  const [loadingLupaAbsen, setLoadingLupaAbsen] = useState(true);
  const [showRekapBulanan, setShowRekapBulanan] = useState(false);
  const [showRekapLogbook, setShowRekapLogbook] = useState(false);
  const [showMappingSimrs, setShowMappingSimrs] = useState(false);
  const [showPoliHariIni, setShowPoliHariIni] = useState(false);
  const [showPasienRanap, setShowPasienRanap] = useState(false);
  const [showKonsultasiMedik, setShowKonsultasiMedik] = useState(false);
  const [simrsCounts, setSimrsCounts] = useState(() => {
    const cached =
      getStaleSharedQuery<SimrsDokterRingkasanResponse>("simrs_ringkasan");
    return {
      poli_belum: cached?.sukses ? (cached.poli_belum ?? 0) : 0,
      pasien_ranap: cached?.sukses ? (cached.pasien_ranap ?? 0) : 0,
      konsultasi_belum: cached?.sukses ? (cached.konsultasi_belum ?? 0) : 0,
    };
  });

  const refreshRingkasanSimrs = useCallback(() => {
    if (!isDokter) return;
    invalidateSharedQuery("simrs_ringkasan");
    getRingkasanSimrsDokter()
      .then((res) => {
        if (res.sukses) {
          seedSharedQuery("simrs_ringkasan", res);
          setSimrsCounts({
            poli_belum: res.poli_belum ?? 0,
            pasien_ranap: res.pasien_ranap ?? 0,
            konsultasi_belum: res.konsultasi_belum ?? 0,
          });
        } else {
          setSimrsCounts({
            poli_belum: 0,
            pasien_ranap: 0,
            konsultasi_belum: 0,
          });
        }
      })
      .catch(() => {});
  }, [isDokter]);

  useEffect(() => {
    if (deferFetch || !isDokter) return;
    let aktif = true;
    prefetchSharedQuery("simrs_ringkasan", getRingkasanSimrsDokter, 60_000)
      .then((res) => {
        if (!aktif) return;
        if (res.sukses) {
          setSimrsCounts({
            poli_belum: res.poli_belum ?? 0,
            pasien_ranap: res.pasien_ranap ?? 0,
            konsultasi_belum: res.konsultasi_belum ?? 0,
          });
        }
      })
      .catch(() => {});
    return () => {
      aktif = false;
    };
  }, [deferFetch, isDokter]);

  const daftarBawahan = bawahan ?? [];
  const daftarBawahanLain = daftarBawahan.filter((b) => b.id !== user?.id);
  const punyaBawahanLain = daftarBawahanLain.length > 0;
  const tampilPersetujuan =
    can("jadwal.kelola") ||
    can("approve.izin") ||
    can("approve.lembur") ||
    can("approve.jadwal") ||
    can("approve.lupa_absen") ||
    punyaBawahanLain;
  const jumlahMenuPersetujuan = [
    can("jadwal.kelola"),
    can("approve.izin"),
    lemburAktif && can("approve.lembur"),
    can("approve.jadwal"),
    can("approve.lupa_absen"),
    daftarBawahan.length > 0,
    punyaBawahanLain,
  ].filter(Boolean).length;

  useEffect(() => {
    if (deferFetch) return;

    const cachedTotals =
      getCachedSharedQuery<ApprovalTotals>("approval_totals");
    if (cachedTotals) {
      Promise.resolve().then(() => {
        setTotalPending(cachedTotals.izin ?? 0);
        setTotalLemburPending(cachedTotals.lembur ?? 0);
        setTotalJadwalPending(cachedTotals.perubahan_jadwal ?? 0);
        setTotalLupaAbsenPending(cachedTotals.lupa_absen ?? 0);
        setLoadingIzin(false);
        setLoadingLembur(false);
        setLoadingJadwal(false);
        setLoadingLupaAbsen(false);
      });
      return;
    }

    if (can("approve.izin")) {
      getPendingLeavesCount()
        .then((res) => {
          if (res.sukses) {
            setTotalPending(res.total);
          }
        })
        .catch(() => {})
        .finally(() => setLoadingIzin(false));
    }

    if (can("approve.lembur")) {
      getLemburMenungguTotal()
        .then((res) => {
          if (res.sukses) {
            setTotalLemburPending(res.total);
          }
        })
        .catch(() => {})
        .finally(() => setLoadingLembur(false));
    }

    if (can("approve.jadwal")) {
      getPerubahanJadwalMenungguTotal()
        .then((res) => {
          if (res.sukses) {
            setTotalJadwalPending(res.total);
          }
        })
        .catch(() => {})
        .finally(() => setLoadingJadwal(false));
    }

    if (can("approve.lupa_absen")) {
      getLupaAbsenMenungguTotal()
        .then((res) => {
          if (res.sukses) {
            setTotalLupaAbsenPending(res.total);
          }
        })
        .catch(() => {})
        .finally(() => setLoadingLupaAbsen(false));
    }
  }, [can, deferFetch]);

  const getDurasi = () => {
    if (!shift) return "";
    const [masukH, masukM] = shift.jam_masuk.split(":").map(Number);
    const [pulangH, pulangM] = shift.jam_pulang.split(":").map(Number);
    let menit = pulangH * 60 + pulangM - (masukH * 60 + masukM);
    if (menit < 0) menit += 24 * 60;
    const jam = Math.floor(menit / 60);
    const sisa = menit % 60;
    return sisa > 0 ? `${jam} jam ${sisa} menit` : `${jam} jam`;
  };

  return (
    <section className="flex flex-col w-full items-center gap-2 px-4 sm:px-6 py-4">
      <div className="flex w-full items-center justify-between gap-2">
        <h1 className="flex items-center gap-2.5 text-base sm:text-lg font-bold text-gray-900">
          <BiCalendar className="shrink-0" />
          <span>{lihatBesok ? "Shift besok" : "Shift hari ini"}</span>
        </h1>
        <button
          type="button"
          onClick={() => setLihatBesok((prev) => !prev)}
          className={`active:scale-95 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            lihatBesok
              ? "border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100"
              : "border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
          }`}>
          <BiCalendar className="text-sm shrink-0" />
          <span>{lihatBesok ? "Shift Hari Ini" : "Shift Besok"}</span>
        </button>
      </div>
      <div className="flex w-full flex-col gap-3 min-[400px]:flex-row">
        {/* Shift */}
        <div className="flex w-full min-[400px]:w-1/2 items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
          <div className="rounded-lg bg-amber-100 p-2">
            <IoSunny className="text-xl text-amber-500" />
          </div>

          <div className="flex flex-col">
            {loading ? (
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-20" />
              </div>
            ) : shift ? (
              <>
                <span
                  className={`w-fit rounded-md px-2 py-0.5 text-xs font-semibold ${shift.kategori === "Pagi" ? "bg-green-100 text-green-600" : shift.kategori === "Sore" ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"}`}>
                  Shift {shift.kategori}
                </span>
                <span className="mt-1 text-sm font-semibold text-gray-800">
                  {shift.jam_masuk} - {shift.jam_pulang}
                </span>
                <span className="text-xs text-gray-500">
                  Durasi {getDurasi()}
                </span>
              </>
            ) : isDokter ? (
              <div className="flex flex-col">
                <span className="w-fit rounded-md bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-600">
                  Fleksibel
                </span>
                <span className="mt-1 text-sm font-semibold text-gray-800">
                  Multi-sesi Dokter
                </span>
                <span className="text-xs text-gray-500">
                  Bisa absen berulang tanpa shift
                </span>
              </div>
            ) : (
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-amber-700">
                  Tidak ada jadwal
                </span>
                <span className="text-[11px] text-gray-500">
                  {lihatBesok
                    ? "Belum ada shift besok"
                    : "Belum ada shift hari ini"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Unit */}
        <div className="flex w-full min-[400px]:w-1/2 items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
          <div className="rounded-lg bg-sky-100 p-2 shrink-0">
            <PiBuildingOfficeFill className="text-xl text-sky-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500">Unit</p>
            <p className="text-xs sm:text-sm font-semibold leading-snug text-gray-800 break-words">
              {user?.unit_kerja?.nama ?? user?.sub_unit?.nama ?? "—"}
            </p>
            {user?.unit_kerja?.nama && user?.sub_unit?.nama && (
              <p className="text-[11px] text-gray-500 truncate">
                {user.sub_unit.nama}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Atasan Langsung — lebar penuh agar rapi meski lebih dari 1 */}
      <div className="flex w-full items-start gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2.5">
        <div className="rounded-lg bg-sky-50 p-1.5 shrink-0 mt-0.5">
          <IoPersonOutline className="text-base text-sky-600" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-gray-500">Atasan Langsung</p>
          {atasan && atasan.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {atasan.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-semibold text-gray-800">
                  {a.nama}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs sm:text-sm font-semibold text-gray-800">—</p>
          )}
        </div>
      </div>
      {/* Pengajuan & Mapping */}
      <section className="w-full rounded-2xl border border-gray-200 bg-white p-3">
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-gray-900">
            Pengajuan & Mapping
          </h3>

          <div
            className={`grid gap-2 ${
              lemburAktif ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"
            }`}>
            <button
              onClick={() => navigate("/izin")}
              onPointerEnter={() => prefetchRoute("izin")}
              onTouchStart={() => prefetchRoute("izin")}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-2 py-3 text-sm font-medium text-orange-600 transition hover:bg-orange-100 active:scale-[0.96]">
              <HiOutlineDocumentText size={20} />
              <span>Izin/Cuti</span>
            </button>

            {lemburAktif && (
              <button
                type="button"
                onClick={() => navigate("/lembur")}
                onPointerEnter={() => prefetchRoute("lembur")}
                onTouchStart={() => prefetchRoute("lembur")}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-2 py-3 text-sm font-medium text-blue-600 transition hover:bg-blue-100 active:scale-[0.96]">
                <BiTimeFive size={20} />
                <span>Lembur</span>
              </button>
            )}

            <button
              onClick={() => navigate("/ubah-jadwal")}
              onPointerEnter={() => prefetchRoute("ubahJadwal")}
              onTouchStart={() => prefetchRoute("ubahJadwal")}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-2 py-3 text-sm font-medium text-indigo-600 transition hover:bg-indigo-100 active:scale-[0.96]">
              <BiCalendarEdit size={20} />
              <span>Perubahan Shift</span>
            </button>

            <button
              type="button"
              onClick={() => setShowMappingSimrs(true)}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-2 py-3 text-sm font-medium text-teal-600 transition hover:bg-teal-100 active:scale-[0.96]">
              <BiServer size={20} />
              <span>Mapping SIMRS</span>
            </button>
          </div>
        </div>
      </section>
      {/* Data SIMRS (khusus Dokter / Dokter Spesialis) */}
      {isDokter && (
        <section className="w-full rounded-2xl border border-gray-200 bg-white p-3">
          <div className="flex flex-col gap-3">
            <h3 className="text-base font-semibold text-gray-900">
              Data SIMRS
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setShowPoliHariIni(true)}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-2 py-3 text-center text-sm font-medium text-sky-600 transition hover:bg-sky-100 active:scale-[0.96]">
                <FaStethoscope size={19} />
                <span>Polik Hari ini</span>
                {simrsCounts.poli_belum > 0 && (
                  <span
                    title={`${simrsCounts.poli_belum} pasien belum diperiksa hari ini`}
                    aria-label={`${simrsCounts.poli_belum} pasien belum diperiksa hari ini`}
                    className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">
                    {simrsCounts.poli_belum}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowPasienRanap(true)}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-2 py-3 text-center text-sm font-medium text-rose-600 transition hover:bg-rose-100 active:scale-[0.96]">
                <FaProcedures size={20} />
                <span>Pasien Ranap</span>
                {simrsCounts.pasien_ranap > 0 && (
                  <span
                    title={`${simrsCounts.pasien_ranap} pasien rawat inap aktif`}
                    aria-label={`${simrsCounts.pasien_ranap} pasien rawat inap aktif`}
                    className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">
                    {simrsCounts.pasien_ranap}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowKonsultasiMedik(true)}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-2 py-3 text-center text-sm font-medium text-violet-600 transition hover:bg-violet-100 active:scale-[0.96]">
                <BiMessageSquareDetail size={20} />
                <span>Konsultasi Medik</span>
                {simrsCounts.konsultasi_belum > 0 && (
                  <span
                    title={`${simrsCounts.konsultasi_belum} konsultasi medik belum dijawab dalam 1 minggu terakhir`}
                    aria-label={`${simrsCounts.konsultasi_belum} konsultasi medik belum dijawab dalam 1 minggu terakhir`}
                    className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">
                    {simrsCounts.konsultasi_belum}
                  </span>
                )}
              </button>
            </div>
          </div>
        </section>
      )}
      {/* Persetujuan & pengelolaan*/}
      <section
        className={`w-full rounded-2xl border border-gray-200 bg-white p-3 ${
          !tampilPersetujuan ? "hidden" : ""
        }`}>
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-gray-900">
            Persetujuan & Pengelolaan
          </h3>

          <div
            className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${
              jumlahMenuPersetujuan <= 4 ? "lg:grid-cols-4" : ""
            }`}>
            {can("jadwal.kelola") && (
              <button
                onClick={() => navigate("/kelola-jadwal")}
                onPointerEnter={() => prefetchRoute("kelolaJadwal")}
                onTouchStart={() => prefetchRoute("kelolaJadwal")}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-2 py-3 text-sm font-medium text-sky-600 transition hover:bg-sky-100 active:scale-[0.96]">
                <BiCalendarWeek size={20} />
                <span>Kelola Jadwal</span>
                {!loadingIzin && totalPending > 0 && (
                  <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                    {totalPending}
                  </span>
                )}
              </button>
            )}

            {can("approve.izin") && (
              <button
                onClick={() => navigate("/persetujuan")}
                onPointerEnter={() => prefetchRoute("persetujuan")}
                onTouchStart={() => prefetchRoute("persetujuan")}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-2 py-3 text-sm font-medium text-orange-600 transition hover:bg-orange-100 active:scale-[0.96]">
                <FaFileCircleCheck size={20} />
                <span>Izin</span>
                {!loadingIzin && totalPending > 0 && (
                  <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                    {totalPending}
                  </span>
                )}
              </button>
            )}

            {lemburAktif && can("approve.lembur") && (
              <button
                type="button"
                onClick={() => navigate("/persetujuan-lembur")}
                onPointerEnter={() => prefetchRoute("persetujuanLembur")}
                onTouchStart={() => prefetchRoute("persetujuanLembur")}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-2 py-3 text-sm font-medium text-blue-600 transition hover:bg-blue-100 active:scale-[0.96]">
                <FaFileCircleCheck size={20} />
                <span>Lembur</span>
                {!loadingLembur && totalLemburPending > 0 && (
                  <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                    {totalLemburPending}
                  </span>
                )}
              </button>
            )}

            {can("approve.jadwal") && (
              <button
                onClick={() => navigate("/persetujuan-jadwal")}
                onPointerEnter={() => prefetchRoute("persetujuanJadwal")}
                onTouchStart={() => prefetchRoute("persetujuanJadwal")}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-2 py-3 text-sm font-medium text-indigo-600 transition hover:bg-indigo-100 active:scale-[0.96]">
                <FaFileCircleCheck size={20} />
                <span>Perubahan Jadwal</span>
                {!loadingJadwal && totalJadwalPending > 0 && (
                  <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                    {totalJadwalPending}
                  </span>
                )}
              </button>
            )}

            {can("approve.lupa_absen") && (
              <button
                type="button"
                onClick={() => navigate("/persetujuan-lupa-absen")}
                onPointerEnter={() => prefetchRoute("persetujuanLupaAbsen")}
                onTouchStart={() => prefetchRoute("persetujuanLupaAbsen")}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-2 py-3 text-sm font-medium text-amber-700 transition hover:bg-amber-100 active:scale-[0.96]">
                <FaFileCircleCheck size={20} />
                <span>Lupa absen</span>
                {!loadingLupaAbsen && totalLupaAbsenPending > 0 && (
                  <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                    {totalLupaAbsenPending}
                  </span>
                )}
              </button>
            )}

            {daftarBawahan.length > 0 && (
              <button
                type="button"
                onClick={() => setShowRekapBulanan(true)}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-3 text-sm font-medium text-emerald-600 transition hover:bg-emerald-100 active:scale-[0.96]">
                <HiOutlineDocumentReport size={20} />
                <span>Rekap Bulanan</span>
              </button>
            )}

            {punyaBawahanLain && (
              <button
                type="button"
                onClick={() => setShowRekapLogbook(true)}
                className="relative flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-2 py-3 text-sm font-medium text-violet-600 transition hover:bg-violet-100 active:scale-[0.96]">
                <HiOutlineClipboardList size={20} />
                <span>Rekap Logbook</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        {showRekapBulanan && (
          <RekapBulananModal
            isOpen={showRekapBulanan}
            bawahan={daftarBawahan}
            onClose={() => setShowRekapBulanan(false)}
          />
        )}

        {showRekapLogbook && (
          <RekapLogbookModal
            isOpen={showRekapLogbook}
            bawahan={daftarBawahanLain}
            bisaVerifikasi={Boolean(hakAkses?.verifikasi_logbook)}
            onClose={() => setShowRekapLogbook(false)}
          />
        )}

        {showMappingSimrs && (
          <MappingSimrsModal
            isOpen={showMappingSimrs}
            onClose={() => setShowMappingSimrs(false)}
            onSaved={refreshRingkasanSimrs}
          />
        )}

        {isDokter && showPoliHariIni && (
          <PoliHariIniModal
            isOpen={showPoliHariIni}
            onClose={() => {
              setShowPoliHariIni(false);
              refreshRingkasanSimrs();
            }}
            onOpenMapping={() => setShowMappingSimrs(true)}
          />
        )}

        {isDokter && showPasienRanap && (
          <PasienRanapModal
            isOpen={showPasienRanap}
            onClose={() => {
              setShowPasienRanap(false);
              refreshRingkasanSimrs();
            }}
            onOpenMapping={() => setShowMappingSimrs(true)}
          />
        )}

        {isDokter && showKonsultasiMedik && (
          <KonsultasiMedikModal
            isOpen={showKonsultasiMedik}
            onClose={() => setShowKonsultasiMedik(false)}
            onOpenMapping={() => setShowMappingSimrs(true)}
            onAnswered={refreshRingkasanSimrs}
          />
        )}
      </Suspense>
    </section>
  );
}
