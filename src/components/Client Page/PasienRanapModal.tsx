import { useCallback, useEffect, useState } from "react";
import { FaProcedures, FaSearch } from "react-icons/fa";
import { FiRefreshCw, FiX } from "react-icons/fi";
import {
  getPasienRanap,
  type PasienRanapItem,
  type PasienRanapResponse,
} from "../../utils/api/SimrsDokter";
import {
  getStaleSharedQuery,
  seedSharedQuery,
} from "../../hooks/useSharedQuery";

const CACHE_KEY = "simrs_pasien_ranap";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onOpenMapping?: () => void;
};

function formatTanggalPendek(iso?: string): string {
  if (!iso || iso === "0000-00-00") return "—";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function PasienRanapModal({
  isOpen,
  onClose,
  onOpenMapping,
}: Props) {
  // Cache in-memory saja (dihapus saat logout/401) tanpa menulis data pasien ke disk.
  const [cached] = useState(() =>
    isOpen ? getStaleSharedQuery<PasienRanapResponse>(CACHE_KEY) : null,
  );
  const [loading, setLoading] = useState(isOpen && !cached?.sukses);
  const [refreshing, setRefreshing] = useState(isOpen);
  const [error, setError] = useState<string | null>(null);
  const [belumMapping, setBelumMapping] = useState(false);
  const [items, setItems] = useState<PasienRanapItem[]>(
    () => cached?.data ?? [],
  );
  const [query, setQuery] = useState("");

  const muatData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setRefreshing(true);
    setError(null);
    setBelumMapping(false);
    try {
      const res = await getPasienRanap();
      if (!res.sukses) {
        setBelumMapping(Boolean(res.belum_mapping));
        setError(res.pesan || "Gagal memuat data pasien rawat inap.");
        setItems([]);
        return;
      }
      seedSharedQuery(CACHE_KEY, res);
      setItems(res.data ?? []);
    } catch (err: unknown) {
      const data = (
        err as { response?: { data?: { pesan?: string; message?: string } } }
      )?.response?.data;
      setError(
        data?.pesan ||
          data?.message ||
          "Gagal terhubung ke server untuk memuat pasien rawat inap.",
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
    getPasienRanap()
      .then((res) => {
        if (!aktif) return;
        if (!res.sukses) {
          setBelumMapping(Boolean(res.belum_mapping));
          setError(res.pesan || "Gagal memuat data pasien rawat inap.");
          setItems([]);
          return;
        }
        seedSharedQuery(CACHE_KEY, res);
        setItems(res.data ?? []);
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
              "Gagal terhubung ke server untuk memuat pasien rawat inap.",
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
  const daftarTampil = q
    ? items.filter(
        (item) =>
          item.no_rm.toLowerCase().includes(q) ||
          item.nm_pasien.toLowerCase().includes(q) ||
          item.no_rawat.toLowerCase().includes(q) ||
          item.nm_bangsal.toLowerCase().includes(q) ||
          item.kd_kamar.toLowerCase().includes(q) ||
          item.diagnosa_awal.toLowerCase().includes(q),
      )
    : items;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pasien-ranap-title"
      onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-lg text-rose-600">
              <FaProcedures />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="pasien-ranap-title"
                  className="text-base font-semibold text-gray-900">
                  Pasien Ranap
                </h2>
                {!loading && !error && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600">
                    {items.length} pasien
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                Pasien rawat inap aktif (DPJP Anda)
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

        {/* Search */}
        {!loading && !error && items.length > 0 && (
          <div className="border-b border-gray-100 px-5 py-3">
            <div className="relative">
              <FaSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari No. RM, nama pasien, bangsal, kamar, atau diagnosa..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-xs text-gray-800 outline-none transition focus:border-rose-400 focus:bg-white focus:ring-2 focus:ring-rose-100"
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-rose-600" />
              <p className="text-xs text-gray-500">
                Memuat daftar pasien rawat inap...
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
                  ? "Tidak ada pasien rawat inap aktif saat ini."
                  : "Tidak ada pasien yang cocok dengan pencarian."}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Menampilkan pasien di kamar_inap aktif dengan DPJP sesuai akun
                SIMRS Anda.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {daftarTampil.map((pasien) => (
                <div
                  key={`${pasien.no_rawat}-${pasien.kd_kamar}-${pasien.tgl_masuk}`}
                  className="cv-auto rounded-2xl border border-gray-200 bg-white p-3.5 transition hover:border-rose-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700">
                          RM: {pasien.no_rm}
                        </span>
                        <span className="font-mono text-[11px] text-gray-400">
                          {pasien.no_rawat}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-gray-900 break-words">
                        {pasien.nm_pasien}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      Dirawat
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">
                      {pasien.nm_bangsal
                        ? `${pasien.nm_bangsal} (${pasien.kd_kamar})`
                        : pasien.kd_kamar}
                    </span>
                    {pasien.kelas && (
                      <span className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-0.5 font-medium text-gray-600">
                        {pasien.kelas}
                      </span>
                    )}
                    <span className="text-gray-500">
                      Masuk: {formatTanggalPendek(pasien.tgl_masuk)}
                      {pasien.jam_masuk ? ` · ${pasien.jam_masuk}` : ""}
                    </span>
                  </div>

                  {pasien.diagnosa_awal && pasien.diagnosa_awal !== "-" && (
                    <div className="mt-2 rounded-xl bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600">
                      <span className="font-semibold text-gray-700">
                        Diagnosa Awal:{" "}
                      </span>
                      {pasien.diagnosa_awal}
                    </div>
                  )}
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
