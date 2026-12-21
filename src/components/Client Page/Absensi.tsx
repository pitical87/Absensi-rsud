import { CiLock, CiLogin, CiLogout } from "react-icons/ci";
import { FaCalendarCheck, FaCalendarXmark } from "react-icons/fa6";
import { HiOutlineExclamationCircle } from "react-icons/hi";
import {
  IoCloudOutline,
  IoDocumentTextOutline,
  IoMoonOutline,
  IoPartlySunnyOutline,
  IoRainyOutline,
  IoSunnyOutline,
  IoThunderstormOutline,
} from "react-icons/io5";
import { LuInfo } from "react-icons/lu";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import useTomorrowWeather from "../../hooks/useTomorrowWeather";
import { prefetchRoute } from "../../routes/prefetchRoutes";
import type { WeatherCategory } from "../../utils/weatherForecast";

const WEATHER_THEMES: Record<
  WeatherCategory,
  {
    container: string;
    iconBox: string;
    title: string;
    text: string;
  }
> = {
  thunderstorm: {
    container: "bg-white border-gray-300",
    iconBox: "bg-indigo-50 text-indigo-600",
    title: "text-indigo-700",
    text: "text-gray-600",
  },
  rain: {
    container: "bg-white border-gray-300",
    iconBox: "bg-sky-50 text-sky-600",
    title: "text-sky-700",
    text: "text-gray-600",
  },
  hot: {
    container: "bg-white border-gray-300",
    iconBox: "bg-amber-50 text-amber-600",
    title: "text-amber-700",
    text: "text-gray-600",
  },
  sunny: {
    container: "bg-white border-gray-300",
    iconBox: "bg-amber-50 text-amber-600",
    title: "text-amber-700",
    text: "text-gray-600",
  },
  cloudy: {
    container: "bg-white border-gray-300",
    iconBox: "bg-slate-100 text-slate-600",
    title: "text-slate-800",
    text: "text-gray-600",
  },
  fog: {
    container: "bg-white border-gray-300",
    iconBox: "bg-slate-100 text-slate-600",
    title: "text-slate-800",
    text: "text-gray-600",
  },
};

function renderWeatherIcon(category: WeatherCategory) {
  switch (category) {
    case "thunderstorm":
      return <IoThunderstormOutline />;
    case "rain":
      return <IoRainyOutline />;
    case "hot":
      return <IoSunnyOutline />;
    case "sunny":
      return <IoPartlySunnyOutline />;
    case "cloudy":
    case "fog":
      return <IoCloudOutline />;
  }
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tanggal = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${tanggal}`;
}

type props = {
  hasMasuk: boolean;
  hasPulang: boolean;
  hasLeave: boolean;
  todayLeave?: {
    jenis: string;
    jenis_cuti?: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
  } | null;
  isDokter?: boolean;
  openSession?: { tanggal: string; tanggal_label: string } | null;
  sesiTerlupakan?: boolean;
  lintasHari?: boolean;
  loading?: boolean;
  ready?: boolean;
  hasSchedule?: boolean;
  showLupaAbsen?: boolean;
  jumlahAlpa?: number;
};

export default function Absensi({
  hasMasuk,
  hasPulang,
  hasLeave,
  todayLeave,
  isDokter,
  openSession,
  sesiTerlupakan,
  lintasHari,
  loading = false,
  ready = false,
  hasSchedule = false,
  showLupaAbsen,
  jumlahAlpa = 0,
}: props) {
  const navigate = useNavigate();
  const { lokasi } = useAuth();
  const adaSesiTerbuka = !!openSession;
  const adaSesiAktif = adaSesiTerbuka && !sesiTerlupakan;
  const tidakAdaJadwal = ready && !loading && !isDokter && !hasSchedule;
  const tampilInfoTanpaJadwal =
    tidakAdaJadwal && !hasLeave && !adaSesiAktif && !hasMasuk;

  const isAbsensiLengkap =
    ready &&
    !loading &&
    !hasLeave &&
    !sesiTerlupakan &&
    !adaSesiAktif &&
    !isDokter &&
    hasMasuk;

  const { weather: tomorrowWeather, loading: loadingWeather } =
    useTomorrowWeather(isAbsensiLengkap, lokasi?.lat, lokasi?.lng);

  // Default disabled: tombol hanya aktif setelah seluruh pengecekan selesai & memenuhi syarat
  const canMasuk =
    ready &&
    !loading &&
    !hasLeave &&
    !adaSesiAktif &&
    (isDokter || (hasSchedule && !hasMasuk));
  const canPulang = ready && !loading && !hasLeave && adaSesiAktif;

  const masukDisabled = !canMasuk;
  const pulangDisabled = !canPulang;

  const tampilLeaveBanner = ready && hasLeave && !!todayLeave;
  const tampilInfoBar =
    (!tampilInfoTanpaJadwal || !!sesiTerlupakan) && !tampilLeaveBanner;

  const pesanLupaPulang =
    openSession && openSession.tanggal !== getYesterdayKey() && openSession.tanggal_label
      ? `Pada ${openSession.tanggal_label} Anda belum absen pulang, Anda akan otomatis absen pulang saat absen masuk.`
      : "Kemarin Anda belum absen pulang, Anda akan otomatis absen pulang saat absen masuk.";

  const infoBarText = loading
    ? "Memeriksa jadwal & status absensi..."
    : !ready
      ? "Status absensi gagal dimuat. Muat ulang halaman."
      : hasLeave
        ? "Anda sedang izin/cuti hari ini."
        : sesiTerlupakan
          ? pesanLupaPulang
          : adaSesiAktif
            ? "Silakan absen pulang."
            : isDokter
              ? hasPulang
                ? "Silakan klik absen masuk untuk sesi berikutnya."
                : "Silakan klik absen masuk."
              : hasMasuk
                ? loadingWeather
                  ? "Memuat perkiraan cuaca besok..."
                  : "Absensi hari ini sudah lengkap."
                : "Silakan klik absen masuk.";

  const weatherTheme = tomorrowWeather
    ? WEATHER_THEMES[tomorrowWeather.category]
    : null;

  const infoBarLocked = loading || !ready || hasLeave || sesiTerlupakan || (!canMasuk && !canPulang);

  const masukSubtitle = loading
    ? "Memeriksa jadwal..."
    : !ready
      ? "Status belum tersedia"
      : hasLeave
        ? "Sedang izin/cuti"
        : adaSesiAktif
          ? isDokter
            ? "Selesaikan sesi berjalan dulu"
            : "Selesaikan shift berjalan dulu"
          : tidakAdaJadwal
            ? "Tidak ada jadwal hari ini"
            : isDokter
              ? hasPulang
                ? "Absen sesi berikutnya"
                : "Untuk absen Masuk"
              : hasMasuk
                ? "Sudah Masuk"
                : "Untuk absen Masuk";

  const pulangSubtitle = loading
    ? "Memeriksa jadwal..."
    : !ready
      ? "Status belum tersedia"
      : hasLeave
        ? "Sedang izin/cuti"
        : sesiTerlupakan
          ? tidakAdaJadwal
            ? "Ditutup otomatis di jadwal berikutnya"
            : "Akan ditutup otomatis saat absen masuk"
          : adaSesiAktif
            ? isDokter
              ? "Selesaikan sesi berjalan"
              : `Pulang shift ${openSession.tanggal_label}`
            : tidakAdaJadwal
              ? "Tidak ada jadwal hari ini"
              : "Absen masuk dulu";

  return (
    <>
      <section className="flex flex-col items-center px-4 sm:px-6 py-2 gap-2">
        <h1 className="flex items-center gap-3 text-lg w-full font-bold">
          <FaCalendarCheck /> Absensi Hari Ini
        </h1>
        {ready && hasLeave && todayLeave && (
          <div className="w-full rounded-xl bg-yellow-50 border border-yellow-200 p-4 flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600 text-lg">
              <IoDocumentTextOutline />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-yellow-800 text-sm">
                Sedang{" "}
                <span>{todayLeave.jenis === "Cuti" ? "Cuti" : "Izin"}</span>
              </span>
              <span className="text-xs text-yellow-600">
                {todayLeave.jenis_cuti ? `${todayLeave.jenis_cuti} — ` : ""}
                {todayLeave.tanggal_mulai} s.d. {todayLeave.tanggal_selesai}
              </span>
            </div>
          </div>
        )}
        {tampilInfoTanpaJadwal && (
          <div
            role="status"
            className="w-full rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center gap-3">
            <div className="w-9 h-9 shrink-0 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-base">
              <FaCalendarXmark />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold text-amber-900 text-sm">
                Tidak ada jadwal hari ini
              </span>
              <span className="text-xs text-amber-700 leading-snug">
                Hubungi atasan langsung jika seharusnya Anda terjadwal masuk.
              </span>
            </div>
          </div>
        )}
        {tampilInfoBar &&
          (isAbsensiLengkap && tomorrowWeather && weatherTheme ? (
            <div
              role="status"
              className={`w-full rounded-xl border p-3 flex items-start gap-3 ${weatherTheme.container}`}>
              <div
                className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-lg ${weatherTheme.iconBox}`}>
                {renderWeatherIcon(tomorrowWeather.category)}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span
                  className={`font-semibold text-xs sm:text-sm ${weatherTheme.title}`}>
                  {tomorrowWeather.headline}
                </span>
                <span className={`text-xs leading-snug ${weatherTheme.text}`}>
                  {tomorrowWeather.advice}
                </span>
              </div>
            </div>
          ) : (
            <div
              className={`bg-white border flex font-semibold items-center gap-2 w-full rounded-xl p-3 text-xs ${!loading && !ready
                  ? "border-red-200 text-red-600"
                  : "border-gray-300 text-blue-500"
                }`}>
              {infoBarLocked ? (
                <CiLock className="text-sm font-semibold shrink-0" />
              ) : (
                <LuInfo className="text-sm font-semibold shrink-0" />
              )}
              <span>{infoBarText}</span>
            </div>
          ))}
        {ready && !loading && lintasHari && (
          <div
            className="w-full rounded-xl bg-indigo-50 border border-indigo-200 p-3
              flex items-center gap-3 text-indigo-700">
            <IoMoonOutline className="text-lg shrink-0" />
            <span className="text-xs leading-snug">
              Absen saat ini adalah{" "}
              <span className="font-semibold">
                shift kemarin yang lintas hari
              </span>
              . Absen pulang masih tersedia hingga 4 jam setelah shift berakhir.
            </span>
          </div>
        )}
        <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 w-full">
          <button
            type="button"
            disabled={masukDisabled}
            onClick={() =>
              navigate("/present/masuk", {
                state: { sesiTerlupakan: sesiTerlupakan ?? false },
              })
            }
            className="
            group min-w-0 w-full rounded-xl border border-blue-200 bg-white p-3 sm:p-4
            transition-colors duration-200 cursor-pointer
            hover:bg-blue-100 hover:border-blue-400
            disabled:opacity-50 disabled:hover:bg-white disabled:hover:border-blue-200
            disabled:cursor-not-allowed active:scale-[0.98]">
            <div className="flex items-center gap-2 sm:gap-3">
              <span
                className="
              flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
              bg-blue-100 transition-colors duration-200
              group-hover:bg-blue-600
              group-disabled:bg-blue-100
            ">
                <CiLogin
                  className="
                  text-xl text-blue-600
                  transition-colors duration-200
                  group-hover:text-white
                  group-disabled:text-blue-600
                "
                />
              </span>

              <div className="flex min-w-0 flex-1 flex-col text-left">
                <span
                  className="
                font-medium text-gray-800
                transition-colors duration-200
                group-hover:text-blue-700
                group-disabled:text-gray-800
              ">
                  Absen Masuk
                </span>

                <span
                  className="
                text-xs text-gray-500 leading-snug
                transition-colors duration-200
                group-hover:text-gray-600
                group-disabled:text-gray-500
              ">
                  {masukSubtitle}
                </span>
              </div>
            </div>
          </button>
          <button
            type="button"
            disabled={pulangDisabled}
            onClick={() =>
              navigate("/present/pulang", {
                state: {
                  tanggal: adaSesiTerbuka ? openSession.tanggal : undefined,
                },
              })
            }
            className="
            group min-w-0 w-full rounded-xl border border-blue-200 bg-white p-3 sm:p-4
            transition-colors duration-200 cursor-pointer
            hover:bg-blue-100 hover:border-blue-400
            disabled:opacity-50 disabled:hover:bg-white disabled:hover:border-blue-200
            disabled:cursor-not-allowed active:scale-[0.98]">
            <div className="flex items-center gap-2 sm:gap-3">
              <span
                className="
              flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
              bg-blue-100 transition-colors duration-200
              group-hover:bg-blue-600
              group-disabled:bg-blue-100
            ">
                <CiLogout
                  className="
                  text-xl text-blue-600
                  transition-colors duration-200
                  group-hover:text-white
                  group-disabled:text-blue-600
                "
                />
              </span>

              <div className="flex min-w-0 flex-1 flex-col text-left">
                <span
                  className="
                font-medium text-gray-800
                transition-colors duration-200
                group-hover:text-blue-700
                group-disabled:text-gray-800
              ">
                  Absen Pulang
                </span>

                <span
                  className="
                text-xs text-gray-500 leading-snug
                transition-colors duration-200
                group-hover:text-gray-600
                group-disabled:text-gray-500
              ">
                  {pulangSubtitle}
                </span>
              </div>
            </div>
          </button>
        </div>
        {!loading && showLupaAbsen && (
          <button
            type="button"
            onClick={() => navigate("/lupa-absen")}
            onPointerEnter={() => prefetchRoute("lupaAbsen")}
            onTouchStart={() => prefetchRoute("lupaAbsen")}
            className="group w-full rounded-xl border border-amber-300 bg-amber-50/80 p-3 sm:p-4 transition-colors duration-200 cursor-pointer hover:bg-amber-100 hover:border-amber-400 active:scale-[0.98]">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-200/80 text-amber-700 transition-colors duration-200 group-hover:bg-amber-600 group-hover:text-white">
                <HiOutlineExclamationCircle className="text-xl" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col text-left">
                <span className="font-semibold text-amber-900 transition-colors duration-200 group-hover:text-amber-950">
                  Ajukan lupa absen
                </span>
                <span className="text-xs text-amber-700 leading-snug">
                  Terdapat {jumlahAlpa} hari tidak absen / alpa dalam 1 bulan terakhir
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                {jumlahAlpa} hari
              </span>
            </div>
          </button>
        )}
      </section>
    </>
  );
}
