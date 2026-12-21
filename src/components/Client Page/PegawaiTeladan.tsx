import { useEffect, useState } from "react";
import { FaMedal, FaStar, FaTrophy } from "react-icons/fa6";
import { FiX } from "react-icons/fi";
import { LuInfo } from "react-icons/lu";
import {
  getPegawaiTeladan,
  type PegawaiTeladanRes,
} from "../../utils/api/Attendence";
import { useAuth } from "../../context/AuthContext";
import useSharedQuery from "../../hooks/useSharedQuery";
import Skeleton from "../Skeleton";

function formatSkor(nilai?: number, maksDesimal = 2): string {
  if (typeof nilai !== "number" || !Number.isFinite(nilai)) return "0";
  const factor = 10 ** maksDesimal;
  const rounded = Math.round(nilai * factor) / factor;
  return rounded.toFixed(maksDesimal).replace(/\.?0+$/, "");
}

function formatDurasiKantor(
  totalMenit?: number,
  totalJam?: number,
): string | null {
  if (typeof totalMenit === "number" && Number.isFinite(totalMenit)) {
    const menit = Math.max(0, Math.round(totalMenit));
    const jam = Math.floor(menit / 60);
    const sisa = menit % 60;
    return sisa > 0 ? `${jam}j ${sisa}m` : `${jam} jam`;
  }
  if (typeof totalJam === "number" && Number.isFinite(totalJam)) {
    return `${totalJam} jam`;
  }
  return null;
}

function PeringkatBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-amber-600 shadow-2xs">
        <FaTrophy className="text-sm" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-600">
        <FaMedal className="text-sm" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-300 bg-orange-100 text-orange-600">
        <FaMedal className="text-sm" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600 tabular-nums">
      {rank}
    </span>
  );
}

function RumusTeladanModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rumus-teladan-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      onClick={onClose}>
      <div
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <FaTrophy className="text-sm" />
            </span>
            <div className="min-w-0">
              <h2
                id="rumus-teladan-title"
                className="truncate text-sm font-bold text-gray-900">
                Cara Perhitungan Pegawai Teladan
              </h2>
              <p className="text-[11px] text-gray-500">
                Sistem 2 Pilar (Skala 0 – 100 Poin)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup informasi perhitungan"
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600">
            <FiX className="text-lg" />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-4 py-4 text-xs leading-relaxed text-gray-700">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
            <p className="font-bold text-blue-900">
              Skor Total = Ketepatan (50) + Kinerja (50)
            </p>
            <p className="mt-1 text-[11px] text-blue-800/90">
              <strong>Syarat wajib:</strong> Pegawai harus mengisi minimal{" "}
              <strong>1 hari logbook</strong> (<code>L ≥ 1</code>). Pegawai
              tanpa logbook otomatis tidak masuk peringkat.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-amber-900">
                1. Pilar Ketepatan
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Maks. 50 Poin
              </span>
            </div>
            <div className="mt-2 rounded-lg border border-amber-100 bg-white px-2.5 py-2 font-mono text-[11px] text-gray-800">
              B_jadwal = min(5, Σ bintang / D)
              <br />
              Ketepatan = 10 × B_jadwal
            </div>
            <p className="mt-1.5 text-[11px] text-gray-600">
              Rata-rata bintang masuk &amp; pulang dibagi hari kerja jadwal (
              <code>D = max(H, J)</code>). Hari alpa bernilai 0 bintang.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-emerald-900">
                2. Pilar Kinerja
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Maks. 50 Poin
              </span>
            </div>
            <div className="mt-2 rounded-lg border border-emerald-100 bg-white px-2.5 py-2 font-mono text-[11px] text-gray-800">
              Kinerja = (L / D) × 25
              <br />
              {"          "}+ min(1, M_efektif / M_target) × 25
            </div>
            <p className="mt-1.5 text-[11px] text-gray-600">
              Menggabungkan <strong>kelengkapan logbook harian (25 poin)</strong>{" "}
              dan{" "}
              <strong>jam kerja pada hari berlogbook (25 poin)</strong> terhadap
              target jam shift.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-[11px] text-gray-600">
            <p className="font-semibold text-gray-800">Keterangan &amp; Seri</p>
            <ul className="mt-1.5 space-y-1">
              <li>
                • <strong>H / J</strong>: hari hadir / hari kerja sesuai jadwal
                (tanpa libur &amp; izin/cuti/sakit disetujui).
              </li>
              <li>
                • <strong>L</strong>: jumlah hari hadir yang terisi minimal 1
                logbook.
              </li>
              <li>
                • <strong>M_efektif</strong>: total jam kerja di kantor khusus
                pada hari yang ada logbooknya.
              </li>
              <li>
                • <strong>Bila Skor Total sama</strong>: diurutkan dari{" "}
                <strong>jam kerja berlogbook terlama</strong>, lalu{" "}
                <strong>tepat waktu masuk terbanyak</strong>.
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 p-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 active:scale-[0.98]">
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PegawaiTeladan({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { user } = useAuth();
  const [showInfo, setShowInfo] = useState(false);
  const { data, loading } = useSharedQuery<PegawaiTeladanRes>(
    "pegawai-teladan",
    () => getPegawaiTeladan(),
  );

  const daftar = data?.daftar ?? [];
  const labelPeriode = data?.periode?.label ?? "Bulan Ini";

  return (
    <section className={embedded ? "w-full" : "px-4 sm:px-6 py-4 w-full"}>
      <div
        className={`${embedded ? "mt-3" : "mt-4"} overflow-hidden rounded-xl border border-gray-300 bg-white`}>
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-linear-to-r from-amber-50/80 to-yellow-50/60 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <FaTrophy className="shrink-0 text-amber-500 text-sm" />
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-900 truncate">
              Top 10 Pegawai Teladan
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
              {labelPeriode}
            </span>
            <button
              type="button"
              onClick={() => setShowInfo(true)}
              aria-label="Lihat cara perhitungan pegawai teladan"
              title="Cara perhitungan pegawai teladan"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-50 active:scale-95">
              <LuInfo className="text-xs shrink-0" />
              <span>Info</span>
            </button>
          </div>
        </div>

        <ul className="flex max-h-80 flex-col overflow-y-auto">
          {loading ? (
            [0, 1, 2, 3].map((i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 border-b border-gray-200 p-3 sm:p-4 last:border-b-0">
                <div className="flex items-center gap-3 min-w-0">
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-3 w-10" />
                </div>
              </li>
            ))
          ) : daftar.length === 0 ? (
            <li className="p-6 text-center text-sm text-gray-400">
              Belum ada data pegawai teladan pada {labelPeriode}.
            </li>
          ) : (
            daftar.map((item) => {
              const iniSaya = user?.id === item.pegawai_id;
              const pembagi = item.hari_pembagi ?? item.hari_tercatat;
              const durasiEfektif = formatDurasiKantor(
                item.menit_kerja_efektif ?? item.total_menit_kerja,
                item.jam_kerja_efektif ?? item.total_jam_kerja,
              );
              const hasSkorTotal = typeof item.skor_total === "number";

              return (
                <li
                  key={item.pegawai_id}
                  className={`flex items-center justify-between gap-3 border-b border-gray-200 p-3 sm:p-3.5 last:border-b-0 ${
                    iniSaya ? "bg-blue-50/60" : ""
                  }`}>
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <PeringkatBadge rank={item.peringkat} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {item.nama}
                        </p>
                        {iniSaya && (
                          <span className="shrink-0 rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            Anda
                          </span>
                        )}
                      </div>
                      {item.unit && (
                        <p className="truncate text-xs text-gray-500">
                          {item.unit}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-gray-400">
                        <span className="font-medium text-amber-600">
                          ★ {formatSkor(item.rata_bintang, 2)}
                        </span>
                        {durasiEfektif && <> · {durasiEfektif}</>}
                        {typeof item.hari_logbook === "number" && (
                          <>
                            {" · "}
                            <span
                              className={
                                item.logbook_lengkap
                                  ? "font-medium text-emerald-600"
                                  : undefined
                              }>
                              Logbook {item.hari_logbook}/{pembagi}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end">
                    {hasSkorTotal ? (
                      <>
                        <span className="text-sm font-bold text-amber-600 tabular-nums">
                          {formatSkor(item.skor_total, 2)}
                          <span className="text-[11px] font-medium text-gray-400">
                            /100
                          </span>
                        </span>
                        <span className="text-[10px] text-gray-400 tabular-nums">
                          Ktp {formatSkor(item.skor_ketepatan, 2)} · Knj{" "}
                          {formatSkor(item.skor_kinerja, 2)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600 tabular-nums">
                          <FaStar className="text-xs text-amber-400" />
                          <span>
                            {formatSkor(item.rata_bintang, 2)}
                            <span className="text-[11px] font-medium text-amber-500/80">
                              /5
                            </span>
                          </span>
                        </span>
                        <span className="text-[11px] text-gray-400 tabular-nums">
                          {durasiEfektif ?? `Total ${formatSkor(item.total_bintang, 2)}`}
                        </span>
                      </>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </div>

      <RumusTeladanModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
    </section>
  );
}
