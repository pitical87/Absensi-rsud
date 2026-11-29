export const routeLoaders = {
  present: () => import("../pages/PresentPage"),
  izin: () => import("../pages/IzinPage"),
  persetujuan: () => import("../pages/PendingLeave"),
  logbook: () => import("../pages/LogbookPage"),
  lembur: () => import("../pages/LemburPage"),
  absenLembur: () => import("../pages/AbsenLemburPage"),
  persetujuanLembur: () => import("../pages/PersetujuanLembur"),
  ubahJadwal: () => import("../pages/PerubahanJadwalPage"),
  persetujuanJadwal: () => import("../pages/PersetujuanPerubahanJadwal"),
  lupaAbsen: () => import("../pages/LupaAbsenPage"),
  persetujuanLupaAbsen: () => import("../pages/PersetujuanLupaAbsen"),
  kelolaJadwal: () => import("../pages/KelolaJadwalPage"),
  verifikasiEmail: () => import("../pages/VerifikasiEmailPage"),
  rekap: () => import("../components/Rekap"),
  profile: () => import("../pages/ProfilPage"),
} as const;

export type RouteKey = keyof typeof routeLoaders;

const prefetched = new Set<RouteKey>();

export function prefetchRoute(key: RouteKey): void {
  if (prefetched.has(key)) return;
  prefetched.add(key);
  routeLoaders[key]().catch(() => {
    prefetched.delete(key);
  });
}

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

function isSlowOrMeteredConnection(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return (
    conn.effectiveType === "slow-2g" ||
    conn.effectiveType === "2g" ||
    conn.effectiveType === "3g"
  );
}

export function prefetchMainMenus(options: {
  lemburAktif: boolean;
  canKelolaJadwal: boolean;
  canApproveIzin: boolean;
  canApproveLembur: boolean;
  canApproveJadwal: boolean;
  canApproveLupaAbsen?: boolean;
}): () => void {
  // Di jaringan lambat / hemat data, hindari prefetch otomatis agar tidak
  // berebut bandwidth dengan API; prefetch tetap jalan saat tombol disentuh/hover.
  if (isSlowOrMeteredConnection()) {
    return () => {};
  }

  // Jangan eager-prefetch "present" (membawa Leaflet + MediaPipe); cukup saat
  // pengguna menyentuh/hover tombol Absen agar koneksi awal tetap ringan.
  const keys: RouteKey[] = ["izin", "ubahJadwal", "logbook", "profile"];
  if (options.lemburAktif) keys.push("lembur");
  if (options.canKelolaJadwal) keys.push("kelolaJadwal");
  if (options.canApproveIzin) keys.push("persetujuan");
  if (options.lemburAktif && options.canApproveLembur) {
    keys.push("persetujuanLembur");
  }
  if (options.canApproveJadwal) keys.push("persetujuanJadwal");
  if (options.canApproveLupaAbsen) keys.push("persetujuanLupaAbsen");

  let cancelled = false;
  let idleId: number | null = null;

  // Muat chunk satu per satu setelah dashboard selesai (delay 3 detik)
  // agar tidak menyumbat 6 koneksi paralel HTTP/1.1.
  const runSequential = async () => {
    for (const key of keys) {
      if (cancelled) return;
      if (!prefetched.has(key)) {
        prefetched.add(key);
        try {
          await routeLoaders[key]();
        } catch {
          prefetched.delete(key);
        }
      }
    }
  };

  const timer = setTimeout(() => {
    if (cancelled) return;
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => {
        void runSequential();
      }, { timeout: 2500 });
    } else {
      void runSequential();
    }
  }, 3000);

  return () => {
    cancelled = true;
    clearTimeout(timer);
    if (
      idleId !== null &&
      typeof window !== "undefined" &&
      "cancelIdleCallback" in window
    ) {
      window.cancelIdleCallback(idleId);
    }
  };
}
