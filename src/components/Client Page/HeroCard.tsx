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
  const { user } = useAuth();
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
        <div className="flex flex-col rounded-2xl bg-blue-600 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-base sm:text-lg font-semibold text-blue-100">
                {GetGreeting()},
              </p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold leading-tight text-white break-words">
                {user?.nama_lengkap}
              </h1>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-blue-100/95">
                {motivationalGreeting}
              </p>
            </div>
            {isDokter && (sesi ?? 0) > 0 && (
              <span className="shrink-0 rounded-full bg-blue-800/40 px-3 py-1 text-xs font-medium text-blue-100">
                Sesi {sesi} hari ini
              </span>
            )}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl bg-blue-300/40 p-4 sm:p-5">
            <div className="min-w-0">
              <div className="text-sm font-medium text-blue-100">Masuk</div>
              <div className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                {loading ? (
                  <Skeleton className="h-8 w-20 bg-blue-400/40" />
                ) : masuk ? (
                  masuk.waktu
                ) : (
                  "-"
                )}
              </div>
              <div className="mt-2 text-sm text-blue-100">
                {loading ? (
                  <Skeleton className="h-3 w-24 bg-blue-400/40" />
                ) : (
                  <span>{masuk ? "Sudah absen" : "Belum absen"}</span>
                )}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-blue-100">Pulang</div>
              <div className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                {loading ? (
                  <Skeleton className="h-8 w-20 bg-blue-400/40" />
                ) : pulang ? (
                  pulang.waktu
                ) : (
                  "-"
                )}
              </div>
              <div className="mt-2 text-sm text-blue-100">
                {loading ? (
                  <Skeleton className="h-3 w-24 bg-blue-400/40" />
                ) : (
                  <span>{pulang ? "Sudah absen" : "Belum absen"}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
