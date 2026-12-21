import HeroCard from "../components/Client Page/HeroCard";
import Absensi from "../components/Client Page/Absensi";
import PresentStatistic, {
  BintangKetepatanCard,
} from "../components/Client Page/PresentStatistic";
import TopNavbar from "../components/Client Page/TopNavbar";
import SifSection from "../components/Client Page/SifSection";
import PerformaBanner from "../components/Client Page/PerformaBanner";
import VerifikasiEmailBanner from "../components/Client Page/VerifikasiEmailBanner";
import { lazy, Suspense, useEffect, useState } from "react";
import { FaTrophy } from "react-icons/fa6";
import { IoIosStats } from "react-icons/io";
import { MdWorkHistory } from "react-icons/md";
import { getDashboard, type DashboardResponse } from "../utils/api/Dashboard";
import { getJadwal, getStatus } from "../utils/api/Attendence";
import { getTodayLeave } from "../utils/api/Leave";
import { cekLupaAbsen } from "../utils/api/LupaAbsen";
import type { CekLupaAbsenResponse } from "../types/LupaAbsenType";
import LogBookSection from "../components/Client Page/LogBookSection";
import { useAuth } from "../context/AuthContext";
import useTodaySession from "../hooks/useTodaySession";
import useOpenSession from "../hooks/useOpenSession";
import useSharedQuery, {
  getCachedSharedQuery,
  prefetchSharedQuery,
  seedSharedQuery,
} from "../hooks/useSharedQuery";
import Skeleton from "../components/Skeleton";
import useSessionShift from "../hooks/useSessionShift";
import {
  GetTodayKey,
  isSesiTerlupakan,
  isShiftLintasHari,
} from "../utils/DateUtils";
import { prefetchMainMenus } from "../routes/prefetchRoutes";
import { normalizeHeroTheme } from "../types/TemaType";

const RecentPresents = lazy(
  () => import("../components/Client Page/RecentPresents"),
);
const PegawaiTeladan = lazy(
  () => import("../components/Client Page/PegawaiTeladan"),
);

type StatusRes = {
  sukses: boolean;
  absen_masuk: { waktu: string; status: string } | null;
  absen_pulang: { waktu: string } | null;
};

type JadwalRes = {
  sukses: boolean;
  shift: {
    id: number;
    kategori: string;
    jam_masuk: string;
    jam_pulang: string;
  } | null;
};

type IzinTodayRes = {
  sukses: boolean;
  hasLeave: boolean;
  izin: null;
};

export default function ClientPage() {
  const [dashboardSettled, setDashboardSettled] = useState(() =>
    Boolean(getCachedSharedQuery<DashboardResponse>("dashboard")),
  );
  const [activeBottomTab, setActiveBottomTab] = useState<
    "statistik" | "riwayat" | "teladan"
  >("statistik");
  const { isDokter, can, lemburAktif, setTemaAplikasi } = useAuth();

  // Muat seluruh ringkasan dashboard dalam 1 request agregat agar menghemat
  // round-trip jaringan; otomatis bergabung ke prefetch paralel dari AuthProvider
  // dan fallback ke endpoint individual bila gagal.
  useEffect(() => {
    if (dashboardSettled) return;
    let aktif = true;
    prefetchSharedQuery("dashboard", getDashboard)
      .then((res) => {
        if (!aktif) return;
        if (res?.sukses) {
          seedSharedQuery("dashboard", res);
          if (typeof res.tema_aplikasi === "string") {
            setTemaAplikasi(normalizeHeroTheme(res.tema_aplikasi));
          }
          if (res.status) seedSharedQuery("status", res.status);
          if (res.jadwal) seedSharedQuery("jadwal", res.jadwal);
          if (res.jadwal_besok?.sukses && res.jadwal_besok.tanggal) {
            seedSharedQuery(`jadwal_besok_${res.jadwal_besok.tanggal}`, {
              sukses: true,
              data: [
                {
                  tanggal: res.jadwal_besok.tanggal,
                  hari: "",
                  shift: res.jadwal_besok.shift,
                },
              ],
            });
          }
          if (res.riwayat) seedSharedQuery("riwayat", res.riwayat);
          if (res.izin_today) seedSharedQuery("izin_today", res.izin_today);
          if (res.lupa_absen) seedSharedQuery("lupa_absen_cek", res.lupa_absen);
          if (res.statistik) seedSharedQuery("statistik", res.statistik);
          if (res.approval_totals) {
            seedSharedQuery("approval_totals", res.approval_totals);
          }
        }
      })
      .catch(() => {
        // Fallback otomatis ke endpoint individual setelah settled
      })
      .finally(() => {
        if (aktif) setDashboardSettled(true);
      });
    return () => {
      aktif = false;
    };
  }, [dashboardSettled, setTemaAplikasi]);

  const canKelolaJadwal = can("jadwal.kelola");
  const canApproveIzin = can("approve.izin");
  const canApproveLembur = can("approve.lembur");
  const canApproveJadwal = can("approve.jadwal");
  const canApproveLupaAbsen = can("approve.lupa_absen");

  // Prefetch chunk halaman menu utama saat idle agar perpindahan menu instan
  useEffect(() => {
    return prefetchMainMenus({
      lemburAktif,
      canKelolaJadwal,
      canApproveIzin,
      canApproveLembur,
      canApproveJadwal,
      canApproveLupaAbsen,
    });
  }, [
    lemburAktif,
    canKelolaJadwal,
    canApproveIzin,
    canApproveLembur,
    canApproveJadwal,
    canApproveLupaAbsen,
  ]);

  const todaySession = useTodaySession(isDokter, dashboardSettled);
  const {
    openSession,
    loading: loadingOpenSession,
    ready: openSessionReady,
  } = useOpenSession(dashboardSettled);

  // Sesi lintas hari (tanggal sesi < hari ini) -> resolve shift pada tanggal sesi,
  // bukan user.shift (yang mengikuti tanggal hari ini).
  const crossDay = !!openSession && openSession.tanggal < GetTodayKey();
  const { shift: sessionShift, loading: loadingSessionShift } = useSessionShift(
    openSession,
    !isDokter && crossDay,
  );

  const sesiTerlupakan =
    !isDokter &&
    !loadingSessionShift &&
    isSesiTerlupakan(openSession, sessionShift);
  const sesiLintasHari =
    !isDokter &&
    !loadingSessionShift &&
    !sesiTerlupakan &&
    isShiftLintasHari(sessionShift);
  const openSesiBerlaku = openSession && !sesiTerlupakan ? openSession : null;

  const { data: leaveRes, loading: loadingLeaveQuery } =
    useSharedQuery<IzinTodayRes>("izin_today", getTodayLeave, {
      enabled: dashboardSettled,
    });
  const { data: lupaAbsenInfo } = useSharedQuery<CekLupaAbsenResponse>(
    "lupa_absen_cek",
    cekLupaAbsen,
    { enabled: dashboardSettled },
  );

  const hasLeave = Boolean(leaveRes?.sukses && leaveRes.hasLeave);
  const todayLeave = leaveRes?.sukses ? (leaveRes.izin ?? null) : null;
  const loadingLeave = !dashboardSettled || loadingLeaveQuery;
  const leaveReady = !loadingLeave && Boolean(leaveRes?.sukses);

  const { data: statusRes, loading: loadingStatusQuery } =
    useSharedQuery<StatusRes>("status", getStatus, {
      enabled: !isDokter && dashboardSettled,
    });
  const { data: jadwalRes, loading: loadingJadwalQuery } =
    useSharedQuery<JadwalRes>("jadwal", getJadwal, {
      enabled: !isDokter && dashboardSettled,
    });
  const loadingStatus = !isDokter && (!dashboardSettled || loadingStatusQuery);
  const loadingJadwal = !isDokter && (!dashboardSettled || loadingJadwalQuery);

  const loadingToday = isDokter ? todaySession.loading : loadingStatus;
  const loadingAbsensi =
    loadingOpenSession ||
    loadingLeave ||
    (isDokter
      ? todaySession.loading
      : loadingStatus || loadingJadwal || (crossDay && loadingSessionShift));

  const statusReady = isDokter ? true : Boolean(statusRes?.sukses);
  const jadwalReady = isDokter ? true : Boolean(jadwalRes?.sukses);
  const sessionShiftReady = isDokter || !crossDay || !loadingSessionShift;
  const absensiReady =
    !loadingAbsensi &&
    openSessionReady &&
    leaveReady &&
    statusReady &&
    jadwalReady &&
    sessionShiftReady;

  const hasSchedule = isDokter ? true : Boolean(jadwalRes?.shift);
  const noSchedule = absensiReady && !isDokter && !hasSchedule;
  const hasMasukNonDokter = !!statusRes?.absen_masuk;
  const hasPulangNonDokter = !!statusRes?.absen_pulang;
  const masukNonDokter = statusRes?.absen_masuk ?? null;
  const pulangNonDokter = statusRes?.absen_pulang
    ? { waktu: statusRes.absen_pulang.waktu }
    : null;

  const hasMasuk = openSesiBerlaku
    ? true
    : isDokter
      ? todaySession.hasMasuk
      : hasMasukNonDokter;
  const hasPulang = openSesiBerlaku
    ? false
    : isDokter
      ? todaySession.hasPulang
      : hasPulangNonDokter;

  const masuk = openSesiBerlaku
    ? { waktu: openSesiBerlaku.jam_masuk, status: openSesiBerlaku.status }
    : isDokter
      ? todaySession.latest
        ? { waktu: todaySession.latest.jam_masuk, status: "" }
        : null
      : masukNonDokter;
  const pulang = openSesiBerlaku
    ? null
    : isDokter
      ? todaySession.latest?.jam_pulang
        ? { waktu: todaySession.latest.jam_pulang }
        : null
      : pulangNonDokter;

  return (
    <div>
      <TopNavbar />
      <PerformaBanner />
      <VerifikasiEmailBanner />
      {/* present section */}
      <Absensi
        hasMasuk={hasMasuk}
        hasPulang={hasPulang}
        hasLeave={hasLeave}
        todayLeave={todayLeave}
        isDokter={isDokter}
        openSession={
          openSession
            ? {
                tanggal: openSession.tanggal,
                tanggal_label: openSession.tanggal_label,
              }
            : null
        }
        sesiTerlupakan={sesiTerlupakan}
        lintasHari={sesiLintasHari}
        loading={loadingAbsensi}
        ready={absensiReady}
        hasSchedule={hasSchedule}
        showLupaAbsen={lupaAbsenInfo?.tampil_tombol ?? false}
        jumlahAlpa={lupaAbsenInfo?.total_alpa ?? 0}
      />
      {/* second top part */}
      <HeroCard
        masuk={masuk}
        pulang={pulang}
        isDokter={isDokter}
        sesi={todaySession.sessions.length}
        loading={loadingToday}
        deferFetch={!dashboardSettled}
      />
      {/* logbook section */}
      <LogBookSection
        hasMasuk={hasMasuk}
        hasPulang={hasPulang}
        hasLeave={hasLeave}
        noSchedule={noSchedule && !openSesiBerlaku && !hasMasuk}
      />
      {/* sif & absensi section */}
      <SifSection deferFetch={!dashboardSettled} />
      {/* Tab Statistik, Riwayat & Pegawai Teladan */}
      <section className="px-4 sm:px-6 pt-2 pb-6 w-full">
        <BintangKetepatanCard
          className="mb-3"
          deferFetch={!dashboardSettled}
        />
        <div
          role="tablist"
          aria-label="Statistik, Riwayat, dan Pegawai Teladan"
          className="grid grid-cols-3 gap-1 rounded-2xl border border-gray-200 bg-gray-100 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeBottomTab === "statistik"}
            onClick={() => setActiveBottomTab("statistik")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs sm:text-sm font-semibold transition ${
              activeBottomTab === "statistik"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-gray-600 hover:text-gray-800"
            }`}>
            <IoIosStats className="text-sm sm:text-base shrink-0" />
            <span>Statistik</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeBottomTab === "riwayat"}
            onClick={() => setActiveBottomTab("riwayat")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs sm:text-sm font-semibold transition ${
              activeBottomTab === "riwayat"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-gray-600 hover:text-gray-800"
            }`}>
            <MdWorkHistory className="text-sm sm:text-base shrink-0" />
            <span>Riwayat</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeBottomTab === "teladan"}
            onClick={() => setActiveBottomTab("teladan")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs sm:text-sm font-semibold transition ${
              activeBottomTab === "teladan"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-gray-600 hover:text-gray-800"
            }`}>
            <FaTrophy className="text-xs sm:text-sm shrink-0" />
            <span>Teladan</span>
          </button>
        </div>

        {activeBottomTab === "statistik" ? (
          <PresentStatistic embedded deferFetch={!dashboardSettled} />
        ) : (
          <Suspense
            fallback={
              <div className="mt-3 space-y-2.5 rounded-2xl border border-gray-200 bg-white p-4">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            }>
            {activeBottomTab === "riwayat" ? (
              <RecentPresents embedded deferFetch={!dashboardSettled} />
            ) : (
              <PegawaiTeladan embedded />
            )}
          </Suspense>
        )}
      </section>
    </div>
  );
}
