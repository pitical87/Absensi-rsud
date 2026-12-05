import { useEffect, useState } from "react";
import { FiWifiOff } from "react-icons/fi";

export default function NetworkStatusBanner() {
  const [offline, setOffline] = useState(
    () => typeof navigator !== "undefined" && !navigator.onLine,
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm">
      <FiWifiOff className="shrink-0" size={14} />
      <span>Koneksi internet terputus. Menunggu jaringan kembali...</span>
    </div>
  );
}
