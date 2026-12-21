import { useParams, useSearchParams, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import StepWizard from "../components/Present Page/StepWizard";
import ValidateLocation from "../components/Present Page/ValidateLocation";
import ValidateSelfie from "../components/Present Page/ValidateSelfie";
import ConfirmAbsenLembur, {
  type HasilAbsenLembur,
} from "../components/Present Page/ConfirmAbsenLembur";
import TopNavbar from "../components/Client Page/TopNavbar";
import {
  FaStar,
  FaRegStar,
  FaTriangleExclamation,
  FaCircleInfo,
} from "react-icons/fa6";
import type { ValidatedLocation } from "../utils/GeoLocation";
import { preloadFaceDetector } from "../utils/FaceDetection";

type PendingData = {
  latitude: number;
  longitude: number;
  accuracy: number;
  distance: number;
  capturedAt: number;
  suspiciousReasons: string[];
  image: string | null;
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

export default function AbsenLemburPage() {
  const { tipe } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mode = tipe === "pulang" ? "pulang" : "masuk";
  const tanggal = searchParams.get("tanggal") || "";
  const [currentStep, setCurrentStep] = useState(0);
  const [hasil, setHasil] = useState<HasilAbsenLembur | null>(null);
  const [pendingData, setPendingData] = useState<PendingData>({
    latitude: 0,
    longitude: 0,
    accuracy: 0,
    distance: 0,
    capturedAt: 0,
    suspiciousReasons: [],
    image: null,
  });

  useEffect(() => {
    if (!tanggal) {
      navigate("/lembur", { replace: true });
    }
  }, [tanggal, navigate]);

  useEffect(() => {
    preloadFaceDetector();
  }, []);

  return (
    <div>
      <TopNavbar />
      {/* steps wizard */}
      <section className="bg-white border-b border-gray-300 px-4 py-3 flex flex-col gap-3">
        <h1 className="text-lg font-bold text-center">
          Absen <span>{mode === "masuk" ? "Masuk" : "Pulang"}</span> Lembur
        </h1>
        <span className="-mt-2 text-sm text-gray-500 text-center">
          Tanggal: {tanggal || "—"}
        </span>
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
          <ConfirmAbsenLembur
            tipe={mode}
            tanggal={tanggal}
            setCurrentStep={setCurrentStep}
            onSuccess={(res) => setHasil(res)}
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
              Absen Lembur Berhasil!
            </h2>
            {hasil?.tipe === "masuk" && (hasil?.menit ?? 0) > 0 && (
              <div className="flex w-full items-center gap-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-800">
                <FaTriangleExclamation className="shrink-0 text-amber-600" />
                <span>
                  Anda terlambat <strong>{hasil.menit}</strong> menit
                </span>
              </div>
            )}
            {hasil?.tipe === "pulang" && hasil?.durasiTeks && (
              <div className="flex w-full items-center gap-3 rounded-xl bg-blue-100 px-4 py-3 text-sm font-medium text-blue-800">
                <FaCircleInfo className="shrink-0 text-blue-600" />
                <span>Durasi lembur: {hasil.durasiTeks}</span>
              </div>
            )}
            {hasil?.pesan && (
              <p className="text-sm text-gray-600 text-center">{hasil.pesan}</p>
            )}
            <BintangSukses nilai={hasil?.bintang} />
            <p className="text-xs text-gray-400">
              {hasil?.bintang !== undefined
                ? `Bintang ketepatan lembur hari ini: ${hasil.bintang}/5`
                : "Bintang ketepatan dihitung dari ketepatan waktu lembur."}
            </p>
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
