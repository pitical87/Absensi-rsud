import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BiCheckCircle, BiMessageSquareDetail } from "react-icons/bi";
import { FaArrowLeft, FaSearch } from "react-icons/fa";
import { FiRefreshCw, FiSend, FiX } from "react-icons/fi";
import {
  getKonsultasiMedik,
  jawabKonsultasiMedik,
  type KonsultasiMedikItem,
  type KonsultasiMedikResponse,
} from "../../utils/api/SimrsDokter";
import {
  getStaleSharedQuery,
  seedSharedQuery,
} from "../../hooks/useSharedQuery";
import Spinner from "../Spinner";

const CACHE_KEY = "simrs_konsultasi_medik";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onOpenMapping?: () => void;
  onAnswered?: () => void;
};

type FilterKonsul = "semua" | "belum" | "sudah";

function formatWaktu(dt?: string | null): string {
  if (!dt) return "—";
  const normalized = dt.replace(" ", "T");
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dt;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export default function KonsultasiMedikModal({
  isOpen,
  onClose,
  onOpenMapping,
  onAnswered,
}: Props) {
  // Cache in-memory saja (dihapus saat logout/401) tanpa menulis data klinis ke disk.
  const [cached] = useState(() =>
    isOpen ? getStaleSharedQuery<KonsultasiMedikResponse>(CACHE_KEY) : null,
  );
  const [loading, setLoading] = useState(isOpen && !cached?.sukses);
  const [refreshing, setRefreshing] = useState(isOpen);
  const [error, setError] = useState<string | null>(null);
  const [belumMapping, setBelumMapping] = useState(false);
  const [items, setItems] = useState<KonsultasiMedikItem[]>(
    () => cached?.data ?? [],
  );
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterKonsul>("semua");

  // Form jawab konsulan
  const [selected, setSelected] = useState<KonsultasiMedikItem | null>(null);
  const [diagnosaJawaban, setDiagnosaJawaban] = useState("");
  const [uraianJawaban, setUraianJawaban] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const muatData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setRefreshing(true);
    setError(null);
    setBelumMapping(false);
    try {
      const res = await getKonsultasiMedik();
      if (!res.sukses) {
        setBelumMapping(Boolean(res.belum_mapping));
        setError(res.pesan || "Gagal memuat data konsultasi medik.");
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
          "Gagal terhubung ke server untuk memuat konsultasi medik.",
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
    getKonsultasiMedik()
      .then((res) => {
        if (!aktif) return;
        if (!res.sukses) {
          setBelumMapping(Boolean(res.belum_mapping));
          setError(res.pesan || "Gagal memuat data konsultasi medik.");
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
              "Gagal terhubung ke server untuk memuat konsultasi medik.",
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
      if (e.key === "Escape" && !submitting) {
        if (selected) {
          setSelected(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, submitting, selected, onClose]);

  if (!isOpen) return null;

  const bukaFormJawab = (item: KonsultasiMedikItem) => {
    setSelected(item);
    setDiagnosaJawaban(item.diagnosa_jawaban || item.diagnosa_kerja || "");
    setUraianJawaban(item.uraian_jawaban || "");
  };

  const handleSubmitJawaban = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    const diag = diagnosaJawaban.trim();
    const uraian = uraianJawaban.trim();

    if (!diag) {
      toast.error("Diagnosa kerja wajib diisi.");
      return;
    }
    if (!uraian) {
      toast.error("Uraian jawaban konsultasi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await jawabKonsultasiMedik({
        no_permintaan: selected.no_permintaan,
        diagnosa_kerja: diag,
        uraian_jawaban: uraian,
      });

      if (!res.sukses) {
        toast.error(res.pesan || "Gagal menyimpan jawaban konsultasi.");
        return;
      }

      toast.success(res.pesan || "Jawaban konsultasi medik berhasil disimpan.");

      const tglJawab =
        res.data?.tgl_jawaban ?? new Date().toISOString().slice(0, 19).replace("T", " ");

      setItems((prev) => {
        const next = prev.map((it) =>
          it.no_permintaan === selected.no_permintaan
            ? {
                ...it,
                sudah_dijawab: true,
                tgl_jawaban: tglJawab,
                diagnosa_jawaban: res.data?.diagnosa_jawaban ?? diag,
                uraian_jawaban: res.data?.uraian_jawaban ?? uraian,
              }
            : it,
        );
        seedSharedQuery<KonsultasiMedikResponse>(CACHE_KEY, {
          sukses: true,
          total: next.length,
          total_belum: next.filter((i) => !i.sudah_dijawab).length,
          total_sudah: next.filter((i) => i.sudah_dijawab).length,
          data: next,
        });
        return next;
      });
      onAnswered?.();
      setSelected(null);
    } catch (err: unknown) {
      const data = (
        err as { response?: { data?: { pesan?: string; message?: string } } }
      )?.response?.data;
      toast.error(
        data?.pesan ||
          data?.message ||
          "Gagal menyimpan jawaban konsultasi medik.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalBelum = items.filter((i) => !i.sudah_dijawab).length;
  const totalSudah = items.filter((i) => i.sudah_dijawab).length;

  const q = query.trim().toLowerCase();
  const daftarTampil = items.filter((item) => {
    if (filterStatus === "belum" && item.sudah_dijawab) return false;
    if (filterStatus === "sudah" && !item.sudah_dijawab) return false;
    if (!q) return true;
    return (
      item.no_rm.toLowerCase().includes(q) ||
      item.nm_pasien.toLowerCase().includes(q) ||
      item.no_permintaan.toLowerCase().includes(q) ||
      item.nm_dokter_pengonsul.toLowerCase().includes(q) ||
      item.diagnosa_kerja.toLowerCase().includes(q) ||
      item.uraian_konsultasi.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="konsultasi-medik-title"
      onClick={() => {
        if (!submitting) onClose();
      }}>
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 pt-5 pb-4">
          <div className="flex items-center gap-3">
            {selected ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSelected(null)}
                aria-label="Kembali ke daftar konsultasi"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gray-100 text-gray-600 transition hover:bg-gray-200 disabled:opacity-50 active:scale-95">
                <FaArrowLeft size={15} />
              </button>
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-xl text-violet-600">
                <BiMessageSquareDetail />
              </div>
            )}
            <div>
              <h2
                id="konsultasi-medik-title"
                className="text-base font-semibold text-gray-900">
                {selected ? "Jawab Konsultasi Medik" : "Konsultasi Medik"}
              </h2>
              <p className="text-xs text-gray-500">
                {selected
                  ? `${selected.no_permintaan} · ${selected.nm_pasien}`
                  : "Permintaan konsultasi yang ditujukan kepada Anda"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {!selected && (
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
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label="Tutup modal"
              className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50">
              <FiX size={20} />
            </button>
          </div>
        </div>

        {/* Mode 1: Form Jawab Konsulan */}
        {selected ? (
          <form
            onSubmit={handleSubmitJawaban}
            className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
            {/* Ringkasan Permintaan */}
            <div className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50/70 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono font-semibold text-gray-700">
                    RM: {selected.no_rm}
                  </span>
                  {selected.jenis_permintaan && (
                    <span className="rounded-md bg-violet-100 px-2 py-0.5 font-semibold text-violet-700">
                      {selected.jenis_permintaan}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-gray-500">
                  {formatWaktu(selected.tanggal)}
                </span>
              </div>
              <p className="text-sm font-semibold text-gray-900">
                {selected.nm_pasien}
              </p>
              {selected.nm_dokter_pengonsul && (
                <p className="text-gray-600">
                  Pengonsul:{" "}
                  <span className="font-semibold text-gray-800">
                    {selected.nm_dokter_pengonsul}
                  </span>
                </p>
              )}
              {selected.diagnosa_kerja && (
                <p className="text-gray-600">
                  Diagnosa Awal:{" "}
                  <span className="font-semibold text-gray-800">
                    {selected.diagnosa_kerja}
                  </span>
                </p>
              )}
              {selected.uraian_konsultasi && (
                <div className="rounded-xl bg-white/90 p-2.5 text-gray-700 whitespace-pre-line">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-violet-600">
                    Uraian Konsultasi
                  </p>
                  {selected.uraian_konsultasi}
                </div>
              )}
            </div>

            {/* Input Diagnosa Kerja Jawaban */}
            <div className="space-y-1.5">
              <label
                htmlFor="konsul-diagnosa-kerja"
                className="block text-xs font-medium text-gray-700">
                Diagnosa Kerja <span className="text-red-500">*</span>
              </label>
              <input
                id="konsul-diagnosa-kerja"
                type="text"
                maxLength={200}
                required
                disabled={submitting}
                value={diagnosaJawaban}
                onChange={(e) => setDiagnosaJawaban(e.target.value)}
                placeholder="Masukkan diagnosa kerja..."
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            {/* Input Uraian Jawaban */}
            <div className="space-y-1.5">
              <label
                htmlFor="konsul-uraian-jawaban"
                className="block text-xs font-medium text-gray-700">
                Jawaban / Advis Konsultasi{" "}
                <span className="text-red-500">*</span>
              </label>
              <textarea
                id="konsul-uraian-jawaban"
                rows={5}
                maxLength={5000}
                required
                disabled={submitting}
                value={uraianJawaban}
                onChange={(e) => setUraianJawaban(e.target.value)}
                placeholder="Tulis jawaban, saran pemeriksaan, atau terapi lanjutan..."
                className="w-full resize-y rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
              <p className="text-right text-[11px] text-gray-400">
                {uraianJawaban.length}/5000
              </p>
            </div>

            {/* Footer Form */}
            <div className="flex gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSelected(null)}
                className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 active:scale-[0.96]">
                Batal
              </button>
              <button
                type="submit"
                disabled={
                  submitting || !diagnosaJawaban.trim() || !uraianJawaban.trim()
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 active:scale-[0.96]">
                {submitting ? (
                  <>
                    <Spinner className="h-4 w-4" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <FiSend size={15} />
                    <span>Simpan Jawaban</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Mode 2: Daftar Konsultasi */}
            {!loading && !error && (
              <div className="space-y-2.5 border-b border-gray-100 px-5 py-3">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFilterStatus("semua")}
                    className={`active:scale-95 rounded-xl border px-2.5 py-2 text-center transition ${
                      filterStatus === "semua"
                        ? "border-violet-300 bg-violet-50 text-violet-700"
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
                    <p className="text-[11px] font-medium">Belum Dijawab</p>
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
                    <p className="text-[11px] font-medium">Sudah Dijawab</p>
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
                      placeholder="Cari No. RM, pasien, pengonsul, atau diagnosa..."
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-xs text-gray-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-2 py-10">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-violet-600" />
                  <p className="text-xs text-gray-500">
                    Memuat daftar konsultasi medik...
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
                      ? "Belum ada permintaan konsultasi medik untuk Anda."
                      : "Tidak ada konsultasi yang cocok dengan filter."}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Data diambil dari konsultasi_medik SIMRS sesuai kode dokter
                    Anda.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {daftarTampil.map((item) => (
                    <div
                      key={item.no_permintaan}
                      className="cv-auto rounded-2xl border border-gray-200 bg-white p-3.5 transition hover:border-violet-200">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700">
                            RM: {item.no_rm || "—"}
                          </span>
                          {item.jenis_permintaan && (
                            <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                              {item.jenis_permintaan}
                            </span>
                          )}
                          {item.status_lanjut && (
                            <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700">
                              {item.status_lanjut}
                            </span>
                          )}
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            item.sudah_dijawab
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}>
                          {item.sudah_dijawab && <BiCheckCircle size={13} />}
                          {item.sudah_dijawab
                            ? "Sudah Dijawab"
                            : "Belum Dijawab"}
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm font-semibold text-gray-900 break-words">
                        {item.nm_pasien || item.no_rawat}
                      </p>

                      <p className="mt-0.5 text-[11px] text-gray-500">
                        {item.nm_dokter_pengonsul
                          ? `Dari: ${item.nm_dokter_pengonsul} · `
                          : ""}
                        {formatWaktu(item.tanggal)}
                      </p>

                      {item.diagnosa_kerja && (
                        <p className="mt-2 text-xs text-gray-700">
                          <span className="font-semibold text-gray-800">
                            Diagnosa:{" "}
                          </span>
                          {item.diagnosa_kerja}
                        </p>
                      )}

                      {item.uraian_konsultasi && (
                        <div className="mt-1.5 rounded-xl bg-gray-50 p-2.5 text-xs text-gray-700 whitespace-pre-line">
                          {item.uraian_konsultasi}
                        </div>
                      )}

                      {item.sudah_dijawab && item.uraian_jawaban && (
                        <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-950">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-700">
                            <span>Jawaban Anda</span>
                            <span>{formatWaktu(item.tgl_jawaban)}</span>
                          </div>
                          {item.diagnosa_jawaban && (
                            <p className="mt-1 font-semibold text-emerald-900">
                              Diagnosa: {item.diagnosa_jawaban}
                            </p>
                          )}
                          <p className="mt-1 whitespace-pre-line text-emerald-900">
                            {item.uraian_jawaban}
                          </p>
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-gray-400">
                          {item.no_permintaan}
                        </span>
                        <button
                          type="button"
                          onClick={() => bukaFormJawab(item)}
                          className={`active:scale-95 ${
                            item.sudah_dijawab
                              ? "rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                              : "inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700"
                          }`}>
                          <FiSend size={12} />
                          <span>
                            {item.sudah_dijawab
                              ? "Ubah Jawaban"
                              : "Jawab Konsulan"}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-100 px-5 py-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 active:scale-[0.98]">
                Tutup
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
