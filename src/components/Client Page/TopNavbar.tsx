import { GetCurrentDateString } from "../../utils/DateUtils";
import NotificationBell from "../NotificationBell";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import Logo from "../../assets/logo_white.svg?react";
import {
  getJadwalBulanan,
  jadwalSayaPdf,
  rekapSayaPdf,
} from "../../utils/api/Attendence";
import { buildJadwalFallbackPdfBlob } from "../../utils/jadwalPdfFallback";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import { FaCalendarAlt, FaFilePdf } from "react-icons/fa";
import { FiX } from "react-icons/fi";
import Spinner from "../Spinner";

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

async function isValidPdfBlob(blob: Blob): Promise<boolean> {
  if (!(blob instanceof Blob) || blob.size < 4) return false;
  try {
    const header = await blob.slice(0, 4).text();
    return header === "%PDF";
  } catch {
    return false;
  }
}

async function bacaPesanErrorBlob(err: unknown): Promise<string | null> {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text) as { pesan?: string; message?: string };
      return parsed.pesan ?? parsed.message ?? null;
    } catch {
      return null;
    }
  }
  if (data && typeof data === "object" && "pesan" in data) {
    const pesan = (data as { pesan?: unknown }).pesan;
    return typeof pesan === "string" ? pesan : null;
  }
  return null;
}

export default function TopNavbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [activeMenu, setActiveMenu] = useState<"notif" | "profile" | null>(
    null,
  );
  const [activeModal, setActiveModal] = useState<"rekap" | "jadwal" | null>(
    null,
  );
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [loadingUnduh, setLoadingUnduh] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loadingUnduh) setActiveModal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal, loadingUnduh]);

  useEffect(() => {
    if (!activeMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMenu(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [activeMenu]);

  const userInitials =
    user?.nama_lengkap
      ?.split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "??";

  const unduhBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const handleCetakRekap = async () => {
    setLoadingUnduh(true);
    try {
      const blob = await rekapSayaPdf(bulan, tahun);
      const bulanPad = String(bulan).padStart(2, "0");
      unduhBlob(blob, `rekap-kehadiran-${tahun}-${bulanPad}.pdf`);
      toast.success("PDF rekap kehadiran berhasil diunduh.");
      setActiveModal(null);
    } catch (err: unknown) {
      const pesan = await bacaPesanErrorBlob(err);
      toast.error(pesan || "Gagal membuat PDF rekap kehadiran.");
    } finally {
      setLoadingUnduh(false);
    }
  };

  const handleDownloadJadwal = async () => {
    setLoadingUnduh(true);
    try {
      const bulanPad = String(bulan).padStart(2, "0");
      let blob: Blob | null = null;
      let perluFallback = false;

      try {
        const candidate = await jadwalSayaPdf(bulan, tahun);
        if (await isValidPdfBlob(candidate)) {
          blob = candidate;
        } else {
          perluFallback = true;
        }
      } catch (err: unknown) {
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status === 404 || status === 405 || status === 501) {
          perluFallback = true;
        } else {
          throw err;
        }
      }

      if (perluFallback || !blob) {
        const res = await getJadwalBulanan(bulan, tahun);
        if (!res.sukses || !res.data) {
          throw new Error("Data jadwal bulanan gagal dimuat.");
        }
        blob = buildJadwalFallbackPdfBlob({
          bulan,
          tahun,
          namaPegawai: user?.nama_lengkap ?? "-",
          nip: user?.nip,
          unitKerja: user?.sub_unit?.nama ?? user?.unit_kerja?.nama,
          jabatan: user?.jabatan?.nama ?? user?.profesi?.nama,
          rows: res.data,
        });
      }

      unduhBlob(blob, `jadwal-shift-${tahun}-${bulanPad}.pdf`);
      toast.success("PDF jadwal shift berhasil diunduh.");
      setActiveModal(null);
    } catch (err: unknown) {
      const pesan = await bacaPesanErrorBlob(err);
      toast.error(pesan || "Gagal mengunduh PDF jadwal shift.");
    } finally {
      setLoadingUnduh(false);
    }
  };

  const handleLogout = async () => {
    setActiveMenu(null);
    await logout(); // AuthContext handle: hapus token + clear state + navigate
  };

  const handleProfileTrigger = () => {
    setActiveMenu((prev) => (prev === "profile" ? null : "profile"));
  };

  return (
    <>
      {activeMenu && (
        <div
          className="fixed inset-0 z-20"
          aria-hidden="true"
          onClick={() => setActiveMenu(null)}
        />
      )}

      <header
        ref={headerRef}
        className="sticky top-0 z-30 w-full border-b border-gray-200 bg-white/95 backdrop-blur-sm">
        <div className="relative flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 flex-col items-start cursor-default">
            <Logo
              preserveAspectRatio="xMinYMid meet"
              className="h-9 sm:h-10 aspect-[2/1] text-blue-600"
            />
            <span className="max-w-full truncate text-xs sm:text-sm text-gray-500">
              {GetCurrentDateString()}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-3.5">
            <NotificationBell
              open={activeMenu === "notif"}
              onOpenChange={(next) => setActiveMenu(next ? "notif" : null)}
            />
            <button
              type="button"
              onClick={handleProfileTrigger}
              aria-expanded={activeMenu === "profile"}
              aria-haspopup="menu"
              aria-label="Menu profil"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-200 active:scale-95">
              {userInitials}
            </button>
          </div>

          {activeMenu === "profile" && (
            <div
              role="menu"
              className="absolute right-4 sm:right-5 top-[calc(100%-0.25rem)] z-50 w-[min(18rem,calc(100vw-2rem))] max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl">
              {/* Header */}
              <div className="border-b border-gray-200 px-4 py-3">
                <h2 className="text-base font-bold leading-snug text-gray-900 break-words">
                  {user?.nama_lengkap}
                </h2>
                {user?.unit_kerja?.nama && (
                  <p className="mt-0.5 text-xs text-gray-500">
                    {user.unit_kerja.nama}
                  </p>
                )}
              </div>

              {/* Menu */}
              <button
                type="button"
                role="menuitem"
                className="w-full cursor-pointer border-b border-gray-100 px-4 py-3 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                onClick={() => {
                  setActiveMenu(null);
                  setActiveModal("rekap");
                }}>
                Rekap Kehadiran
              </button>

              <button
                type="button"
                role="menuitem"
                className="w-full cursor-pointer border-b border-gray-100 px-4 py-3 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                onClick={() => {
                  setActiveMenu(null);
                  setActiveModal("jadwal");
                }}>
                Download Jadwal
              </button>

              <button
                type="button"
                role="menuitem"
                className="w-full cursor-pointer border-b border-gray-100 px-4 py-3 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                onClick={() => {
                  setActiveMenu(null);
                  navigate("/profile");
                }}>
                Profile
              </button>

              <button
                type="button"
                role="menuitem"
                className="w-full cursor-pointer px-4 py-3 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                onClick={handleLogout}>
                Keluar
              </button>
            </div>
          )}
        </div>
      </header>

      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-unduh-title"
          onClick={() => {
            if (!loadingUnduh) setActiveModal(null);
          }}>
          <div
            className="flex w-full max-w-md flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                    activeModal === "jadwal"
                      ? "bg-blue-100 text-blue-600"
                      : "bg-emerald-100 text-emerald-600"
                  }`}>
                  {activeModal === "jadwal" ? (
                    <FaCalendarAlt size={17} />
                  ) : (
                    <FaFilePdf size={18} />
                  )}
                </div>
                <div>
                  <h2
                    id="modal-unduh-title"
                    className="text-base font-semibold text-gray-900">
                    {activeModal === "jadwal"
                      ? "Download Jadwal"
                      : "Rekap Kehadiran"}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {activeModal === "jadwal"
                      ? `Jadwal shift kerja 1 bulan (${user?.nama_lengkap})`
                      : `Daftar hadir & logbook 1 bulan (${user?.nama_lengkap})`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={loadingUnduh}
                onClick={() => setActiveModal(null)}
                aria-label="Tutup modal"
                className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50">
                <FiX size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="modal-unduh-bulan"
                    className="text-xs font-medium text-gray-600">
                    Bulan
                  </label>
                  <select
                    id="modal-unduh-bulan"
                    value={bulan}
                    disabled={loadingUnduh}
                    onChange={(e) => setBulan(Number(e.target.value))}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                    {BULAN_ID.map((b, i) => (
                      <option key={b} value={i + 1}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="modal-unduh-tahun"
                    className="text-xs font-medium text-gray-600">
                    Tahun
                  </label>
                  <input
                    id="modal-unduh-tahun"
                    type="number"
                    value={tahun}
                    disabled={loadingUnduh}
                    onChange={(e) => setTahun(Number(e.target.value))}
                    min={2020}
                    max={new Date().getFullYear() + 1}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-2 border-t border-gray-100 px-5 py-4">
              <button
                type="button"
                disabled={loadingUnduh}
                onClick={() => setActiveModal(null)}
                className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 active:scale-[0.96]">
                Batal
              </button>
              <button
                type="button"
                disabled={loadingUnduh}
                onClick={
                  activeModal === "jadwal"
                    ? handleDownloadJadwal
                    : handleCetakRekap
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 active:scale-[0.96]">
                {loadingUnduh ? (
                  <>
                    <Spinner />
                    <span>Membuat PDF...</span>
                  </>
                ) : (
                  <>
                    <FaFilePdf size={14} />
                    <span>Unduh PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
