import { useCallback, useEffect, useState } from "react";
import { FaSearch, FaStethoscope } from "react-icons/fa";
import { FiRefreshCw, FiX } from "react-icons/fi";
import {
  getPoliHariIni,
  type PasienPoliItem,
  type PoliHariIniResponse,
} from "../../utils/api/SimrsDokter";
import {
  getStaleSharedQuery,
  seedSharedQuery,
} from "../../hooks/useSharedQuery";

const CACHE_KEY = "simrs_poli_hari_ini";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onOpenMapping?: () => void;
};

type FilterStatus = "semua" | "belum" | "sudah";

function formatTanggalId(iso?: string | null): string {
  if (!iso) return "Hari ini";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

function statusBadgeCls(stts: string): string {
  const lower = stts.trim().toLowerCase();
  if (lower === "sudah") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (lower === "belum") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  if (lower === "batal") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-700";
}

export default function PoliHariIniModal({
  isOpen,
  onClose,
  onOpenMapping,
}: Props) {
  // Cache in-memory saja (dihapus saat logout/401) agar buka ulang modal terasa
  // instan di jaringan lambat tanpa menulis data pasien ke storage disk.
  const [cached] = useState(() =>
    isOpen ? getStaleSharedQuery<PoliHariIniResponse>(CACHE_KEY) : null,
  );
  const [loading, setLoading] = useState(isOpen && !cached?.sukses);
  const [refreshing, setRefreshing] = useState(isOpen);
  const [error, setError] = useState<string | null>(null);
  const [belumMapping, setBelumMapping] = useState(false);
  const [tanggal, setTanggal] = useState<string | null>(
    () => cached?.tanggal ?? null,
  );
  const [items, setItems] = useState<PasienPoliItem[]>(
    () => cached?.data ?? [],
  );
  const [totalBelum, setTotalBelum] = useState(() => cached?.total_belum ?? 0);
  const [totalSudah, setTotalSudah] = useState(() => cached?.total_sudah ?? 0);
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("semua");

  const muatData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setRefreshing(true);
    setError(null);
    setBelumMapping(false);
    try {
      const res = await getPoliHariIni();
      if (!res.sukses) {
        setBelumMapping(Boolean(res.belum_mapping));
        setError(res.pesan || "Gagal memuat data pasien poliklinik hari ini.");
        setItems([]);
        setTotalBelum(0);
        setTotalSudah(0);
        return;
      }
      seedSharedQuery(CACHE_KEY, res);
      setTanggal(res.tanggal ?? null);
      setItems(res.data ?? []);
      setTotalBelum(res.total_belum ?? 0);
      setTotalSudah(res.total_sudah ?? 0);
    } catch (err: unknown) {
      const data = (
        err as { response?: { data?: { pesan?: string; message?: string } } }
      )?.response?.data;
      setError(
        data?.pesan ||
          data?.message ||
          "Gagal terhubung ke server untuk memuat pasien poliklinik.",
      );
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let aktif = true;
    getPoliHariIni()
      .then((res) => {
        if (!aktif) return;
        if (!res.sukses) {
          setBelumMapping(Boolean(res.belum_mapping));
          setError(res.pesan || "Gagal memuat data pasien poliklinik hari ini.");
          setItems([]);
          setTotalBelum(0);
          setTotalSudah(0);
          return;
        }
        seedSharedQuery(CACHE_KEY, res);
        setTanggal(res.tanggal ?? null);
        setItems(res.data ?? []);
        setTotalBelum(res.total_belum ?? 0);
        setTotalSudah(res.total_sudah ?? 0);
      })
      .catch((err: unknown) => {
        if (!aktif) return;
        if (!cached?.sukses) {
          const data = (
            err as { response?: { data?: { pesan?: string; message?: string } } }
          )?.response?.data;
          setError(
            data?.pesan ||
              data?.message ||
              "Gagal terhubung ke server untuk memuat pasien poliklinik.",
          );
        }
      })
      .finally(() => {
        if (aktif) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      aktif = false;
    };
  }, [isOpen, cached]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const daftarTampil = items.filter((item) => {
    if (filterStatus === "belum" && item.stts.toLowerCase() !== "belum") {
      return false;
    }
    if (filterStatus === "sudah" && item.stts.toLowerCase() !== "sudah") {
      return false;
    }
    if (!q) return true;
    return (
      item.no_rm.toLowerCase().includes(q) ||
      item.nm_pasien.toLowerCase().includes(q) ||
      item.no_reg.toLowerCase().includes(q) ||
      item.nm_poli.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="poli-hari-ini-title"
      onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-lg text-sky-600">
              <FaStethoscope />
            </div>
            <div>
              <h2
                id="poli-hari-ini-title"
                className="text-base font-semibold text-gray-900">
                Polik Hari Ini
              </h2>
              <p className="text-xs text-gray-500">
                {formatTanggalId(tanggal)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => muatData(items.length === 0)}
              aria-label="Muat ulang data"
              className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50">
              <FiRefreshCw
                size={18}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600">
              <FiX size={20} />
            </button>
          </div>
        </div>

        {/* Filter & Search */}
        {!loading && !error && (
          <div className="space-y-2.5 border-b border-gray-100 px-5 py-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFilterStatus("semua")}
                className={`active:scale-95 rounded-xl border px-2.5 py-2 text-center transition ${
                  filterStatus === "semua"
                    ? "border-sky-300 bg-sky-50 text-sky-700"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                }`}>
                <p className="text-[11px] font-medium">Semua</p>
                <p className="text-base font-bold leading-tight">
                  {items.length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("belum")}
                className={`active:scale-95 rounded-xl border px-2.5 py-2 text-center transition ${
                  filterStatus === "belum"
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                }`}>
                <p className="text-[11px] font-medium">Belum</p>
                <p className="text-base font-bold leading-tight">
                  {totalBelum}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("sudah")}
                className={`active:scale-95 rounded-xl border px-2.5 py-2 text-center transition ${
                  filterStatus === "sudah"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                }`}>
                <p className="text-[11px] font-medium">Sudah</p>
                <p className="text-base font-bold leading-tight">
                  {totalSudah}
                </p>
              </button>
            </div>

            {items.length > 0 && (
              <div className="relative">
                <FaSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari No. RM atau nama pasien..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-xs text-gray-800 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                />
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-sky-600" />
              <p className="text-xs text-gray-500">
                Memuat daftar pasien poliklinik...
              </p>
            </div>
          ) : error ? (
            <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
              <p className="text-xs font-medium text-amber-800">{error}</p>
              {belumMapping && onOpenMapping ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMapping();
                  }}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 active:scale-95">
                  Buka Mapping SIMRS
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => muatData(true)}
                  className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 active:scale-95">
                  Coba Lagi
                </button>
              )}
            </div>
          ) : daftarTampil.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-10 text-center">
              <p className="text-sm font-medium text-gray-600">
                {items.length === 0
                  ? "Belum ada pasien poliklinik hari ini."
                  : "Tidak ada pasien yang cocok dengan filter."}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Data diambil dari reg_periksa SIMRS sesuai kode dokter Anda.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {daftarTampil.map((pasien) => (
                <div
                  key={pasien.no_rawat}
                  className="cv-auto flex items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3 transition hover:border-sky-200">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700">
                        RM: {pasien.no_rm}
                      </span>
                      {pasien.no_reg && (
                        <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-semibold text-sky-700">
                          No. {pasien.no_reg}
                        </span>
                      )}
                      {pasien.jam_reg && (
                        <span className="text-[11px] text-gray-400">
                          {pasien.jam_reg}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-gray-900 break-words">
                      {pasien.nm_pasien}
                    </p>
                    {(pasien.nm_poli || pasien.umur || pasien.jk) && (
                      <p className="mt-0.5 text-[11px] text-gray-500">
                        {[
                          pasien.nm_poli,
                          pasien.jk === "L"
                            ? "Laki-laki"
                            : pasien.jk === "P"
                              ? "Perempuan"
                              : "",
                          pasien.umur,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusBadgeCls(pasien.stts)}`}>
                    {pasien.stts || "Belum"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 active:scale-[0.98]">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
