import { useState } from "react";
import { FaCheck, FaSearch } from "react-icons/fa";
import type { PegawaiJadwal } from "../../types/JadwalType";

type Props = {
  isOpen: boolean;
  pegawai: PegawaiJadwal[];
  sudahAdaJadwal: Set<number>;
  terpilihSebelumnya: number[];
  onPilih: (p: PegawaiJadwal[]) => void;
  onTutup: () => void;
};

export default function PegawaiPickerModal({
  isOpen,
  pegawai,
  sudahAdaJadwal,
  terpilihSebelumnya,
  onPilih,
  onTutup,
}: Props) {
  const [q, setQ] = useState("");
  const [pilihan, setPilihan] = useState<number[]>(() => [
    ...terpilihSebelumnya,
  ]);

  if (!isOpen) return null;

  const toggle = (id: number) => {
    setPilihan((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const gunakan = () => {
    const pegawaiPilihan = pilihan
      .map((id) => pegawai.find((p) => p.id === id))
      .filter((p): p is PegawaiJadwal => Boolean(p));
    onPilih(pegawaiPilihan);
  };

  const query = q.trim().toLowerCase();
  const hasil =
    query === ""
      ? pegawai
      : pegawai.filter(
          (p) =>
            p.nama_lengkap.toLowerCase().includes(query) ||
            (p.unit_nama ?? "").toLowerCase().includes(query) ||
            (p.sub_unit_nama ?? "").toLowerCase().includes(query),
        );

  const semuaTercentang =
    hasil.length > 0 && hasil.every((p) => pilihan.includes(p.id));

  const checkAll = () => {
    const idHasil = hasil.map((p) => p.id);
    setPilihan(
      (prev) =>
        semuaTercentang
          ? prev.filter((id) => !idHasil.includes(id)) // lepas semua yang tampil
          : [...new Set([...prev, ...idHasil])], // tambah yang tampil
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center"
      onClick={onTutup}>
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl shadow-xl w-full max-w-md mx-auto max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-4 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Pilih Pegawai</h2>
          <div className="relative">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama / unit..."
              className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm text-gray-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={checkAll}
          disabled={hasil.length === 0}
          className="mx-6 mb-2 self-end text-sm font-medium text-blue-600 hover:text-blue-700 disabled:text-gray-400">
          {semuaTercentang ? "Lepas semua" : "Centang semua"}
        </button>
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {hasil.length === 0 ? (
            <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-400">
              Belum ada pegawai aktif.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {hasil.map((p) => {
                const tercentang = pilihan.includes(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => toggle(p.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition active:scale-[0.98] ${
                        tercentang
                          ? "border-blue-400 bg-blue-50"
                          : "border-transparent hover:bg-blue-50"
                      }`}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {p.nama_lengkap}
                        </p>
                        {(p.unit_nama || p.sub_unit_nama) && (
                          <p className="truncate text-xs text-gray-500">
                            {p.sub_unit_nama
                              ? `${p.unit_nama ?? ""} — ${p.sub_unit_nama}`
                              : p.unit_nama}
                          </p>
                        )}
                      </div>
                      <span className="flex shrink-0 items-center gap-2">
                        {sudahAdaJadwal.has(p.id) && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-600">
                            Sudah ada
                          </span>
                        )}
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            tercentang
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-gray-300 bg-white text-transparent"
                          }`}>
                          <FaCheck className="text-[10px]" />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-gray-100 p-4 space-y-3">
          <button
            type="button"
            onClick={gunakan}
            disabled={pilihan.length === 0}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500">
            Gunakan ({pilihan.length} pegawai)
          </button>
          <button
            type="button"
            onClick={onTutup}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-700 font-medium hover:bg-gray-50 transition active:scale-[0.98]">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
