import { useCallback, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import useSharedQuery from "../../hooks/useSharedQuery";
import {
  getJadwalMingguan,
  type JadwalMingguanRes,
} from "../../utils/api/Attendence";
import {
  GetGreeting,
  GetRandomGreeting,
  GetTomorrowKey,
} from "../../utils/DateUtils";
import Skeleton from "../Skeleton";
import { HERO_THEME_VISUALS } from "../../types/TemaType";
import { HeroThemeBackdrop, HeroThemeParticles } from "./HeroThemeDecor";

type props = {
  masuk: { waktu: string; status: string } | null;
  pulang: { waktu: string } | null;
  isDokter?: boolean;
  sesi?: number;
  loading?: boolean;
  deferFetch?: boolean;
};

export default function HeroCard({
  masuk,
  pulang,
  isDokter,
  sesi,
  loading,
  deferFetch = false,
}: props) {
  const { user, temaAplikasi } = useAuth();
  const themeVisual = HERO_THEME_VISUALS[temaAplikasi] ?? HERO_THEME_VISUALS.default;
  const isDefaultTheme = temaAplikasi === "default";
  const [greetingSeed] = useState(() => Math.floor(Math.random() * 1000));
  const tomorrowKey = GetTomorrowKey();
  const hourNow = new Date().getHours();
  const butuhJadwalBesok = Boolean(pulang) || hourNow >= 15 || hourNow < 4;
  const fetchTomorrowSchedule = useCallback(
    () => getJadwalMingguan(tomorrowKey),
    [tomorrowKey],
  );
  const { data: jadwalBesokRes } = useSharedQuery<JadwalMingguanRes>(
    `jadwal_besok_${tomorrowKey}`,
    fetchTomorrowSchedule,
    {
      enabled: !isDokter && !deferFetch && Boolean(user) && butuhJadwalBesok,
      ttl: 15 * 60_000,
    },
  );

  const tomorrowShift =
    !isDokter && jadwalBesokRes?.sukses
      ? (jadwalBesokRes.data?.find((d) => d.tanggal === tomorrowKey)?.shift ??
        null)
      : undefined;

  const motivationalGreeting = GetRandomGreeting({
    tomorrowShift,
    hasPulang: Boolean(pulang),
    seed: greetingSeed,
  });
  return (
    <>
      <section className="px-4 sm:px-6 pt-4 pb-2">
        <div className={themeVisual.cardClass}>
          <HeroThemeBackdrop theme={temaAplikasi} />
          <div className={isDefaultTheme ? undefined : "relative z-10"}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p
                  className={`text-base sm:text-lg font-semibold ${themeVisual.subtitleClass}`}>
                  {GetGreeting()},
                </p>
                <h1 className="mt-0.5 text-xl sm:text-2xl font-bold leading-tight text-white break-words">
                  {user?.nama_lengkap}
                </h1>
                <p
                  className={`mt-2 text-xs sm:text-sm leading-relaxed opacity-95 ${themeVisual.subtitleClass}`}>
                  {motivationalGreeting}
                </p>
              </div>
              {isDokter && (sesi ?? 0) > 0 && (
                <span className={themeVisual.badgeClass}>
                  Sesi {sesi} hari ini
                </span>
              )}
            </div>
            <div className={themeVisual.panelClass}>
              <div className="min-w-0">
                <div className={`text-sm font-medium ${themeVisual.subtitleClass}`}>
                  Masuk
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                  {loading ? (
                    <Skeleton className={`h-8 w-20 ${themeVisual.skeletonClass}`} />
                  ) : masuk ? (
                    masuk.waktu
                  ) : (
                    "-"
                  )}
                </div>
                <div className={`mt-2 text-sm ${themeVisual.subtitleClass}`}>
                  {loading ? (
                    <Skeleton className={`h-3 w-24 ${themeVisual.skeletonClass}`} />
                  ) : (
                    <span>{masuk ? "Sudah absen" : "Belum absen"}</span>
                  )}
                </div>
              </div>
              <div className="min-w-0">
                <div className={`text-sm font-medium ${themeVisual.subtitleClass}`}>
                  Pulang
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                  {loading ? (
                    <Skeleton className={`h-8 w-20 ${themeVisual.skeletonClass}`} />
                  ) : pulang ? (
                    pulang.waktu
                  ) : (
                    "-"
                  )}
                </div>
                <div className={`mt-2 text-sm ${themeVisual.subtitleClass}`}>
                  {loading ? (
                    <Skeleton className={`h-3 w-24 ${themeVisual.skeletonClass}`} />
                  ) : (
                    <span>{pulang ? "Sudah absen" : "Belum absen"}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <HeroThemeParticles theme={temaAplikasi} />
        </div>
      </section>
    </>
  );
}
