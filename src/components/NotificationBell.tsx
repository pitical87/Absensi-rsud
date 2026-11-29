import { useEffect, useState } from "react";
import { IoIosNotificationsOutline } from "react-icons/io";
import { FiCheckCircle } from "react-icons/fi";
import { useNavigate } from "react-router";
import useNotifications from "../hooks/useNotifications";
import type { NotifikasiItem, NotifikasiTipe } from "../types/NotifikasiType";
import { mapNotifUrl } from "../utils/NotifUrl";
import Skeleton from "./Skeleton";
import {
  dukungNotifikasiOs,
  izinNotifikasi,
  subscribeWebPush,
  tampilkanNotifikasi,
} from "../utils/OsNotification";

const WARNA_TIPE: Record<NotifikasiTipe, string> = {
  info: "bg-blue-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  success: "bg-emerald-500",
};

function waktuRelatif(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const detik = Math.floor((Date.now() - t) / 1000);
  if (detik < 60) return "baru saja";
  const menit = Math.floor(detik / 60);
  if (menit < 60) return `${menit} mnt lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 7) return `${hari} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(t);
}

type NotificationBellProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function NotificationBell({
  open: controlledOpen,
  onOpenChange,
}: NotificationBellProps = {}) {
  const navigate = useNavigate();
  const { items, unreadCount, loading, markRead, markAllRead } =
    useNotifications();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === "function" ? next(open) : next;
    if (!isControlled) setInternalOpen(resolved);
    onOpenChange?.(resolved);
  };

  const [izin, setIzin] = useState<NotificationPermission | null>(
    dukungNotifikasiOs() ? Notification.permission : null,
  );

  const aktifkanNotifikasi = async () => {
    const hasil = await izinNotifikasi();
    setIzin(hasil);
    if (hasil === "granted") {
      await subscribeWebPush();
      await tampilkanNotifikasi(
        "Notifikasi aktif",
        "Anda akan menerima notifikasi di perangkat ini",
        "/",
      );
    }
  };

  useEffect(() => {
    if (izin !== "granted") return;
    subscribeWebPush();
  }, [izin]);

  useEffect(() => {
    if (!open || isControlled) return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInternalOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open, isControlled]);

  const handleKlikItem = async (item: NotifikasiItem) => {
    setOpen(false);
    if (!item.is_read) await markRead(item.id);
    const target = mapNotifUrl(item);
    if (target) navigate(target);
  };

  return (
    <div className={isControlled ? "" : "relative"}>
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-gray-100"
        aria-label="Notifikasi">
        <IoIosNotificationsOutline className="text-2xl text-gray-700" />
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          {!isControlled && (
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          )}

          <div
            role="dialog"
            aria-label="Daftar notifikasi"
            className={`${
              isControlled
                ? "absolute right-4 sm:right-5 top-[calc(100%-0.25rem)]"
                : "absolute right-0 top-11"
            } z-50 flex w-[min(20rem,calc(100vw-2rem))] max-h-[calc(100dvh-5.5rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl`}>
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-gray-900">
                  Notifikasi
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-600">
                    {unreadCount} baru
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="flex cursor-pointer items-center gap-1 text-xs font-medium text-blue-600 transition-colors hover:text-blue-700">
                  <FiCheckCircle size={14} />
                  Semua dibaca
                </button>
              )}
            </div>

            {izin === "default" && (
              <button
                type="button"
                onClick={aktifkanNotifikasi}
                className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 border-b border-gray-200 bg-blue-50 px-4 py-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100">
                <IoIosNotificationsOutline size={16} />
                Aktifkan notifikasi HP
              </button>
            )}

            <div className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto">
              {loading && items.length === 0 ? (
                <div className="divide-y divide-gray-100">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-start gap-3 px-4 py-3">
                      <Skeleton className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-full rounded" />
                        <Skeleton className="h-3 w-2/3 rounded" />
                        <Skeleton className="h-2.5 w-24 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-400">
                  Tidak ada notifikasi.
                </div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleKlikItem(item)}
                    className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                      item.is_read ? "" : "bg-blue-50/60"
                    }`}>
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                        WARNA_TIPE[item.tipe] ?? "bg-blue-500"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-snug text-gray-700">
                        {item.isi}
                      </p>
                      <span className="mt-0.5 block text-[11px] text-gray-400">
                        {item.kategori_label ?? "Umum"}
                        {waktuRelatif(item.dibuat_pada) && (
                          <> · {waktuRelatif(item.dibuat_pada)}</>
                        )}
                      </span>
                    </div>
                    {!item.is_read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}


