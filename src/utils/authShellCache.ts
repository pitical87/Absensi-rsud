import type {
  Bawahan,
  HakAkses,
  Lokasi,
  User,
} from "../context/AuthContext";
import { normalizeHeroTheme, type HeroThemeKey } from "../types/TemaType";

/**
 * Snapshot ringan khusus UI shell di sessionStorage (terisolasi per tab &
 * otomatis terhapus saat tab ditutup).
 *
 * Prinsip keamanan:
 * - TIDAK pernah menyimpan token/kredensial (autentikasi tetap via HttpOnly cookie).
 * - TIDAK pernah menyimpan data klinis/pasien SIMRS.
 * - Hanya dipakai untuk menampilkan kerangka UI seketika saat reload sementara
 *   GET /me SELALU memvalidasi ulang sesi ke server di latar belakang.
 * - Langsung dibersihkan saat logout, gagal validasi /me, atau menerima HTTP 401.
 */
const STORAGE_KEY = "maro_auth_shell_v1";
const MAX_AGE_MS = 5 * 60 * 1000; // 5 menit

export type AuthShellSnapshot = {
  savedAt: number;
  user: User;
  lokasi: Lokasi | null;
  bawahan: Bawahan[];
  atasan: Bawahan[];
  hakAkses: HakAkses | null;
  lemburAktif: boolean;
  temaAplikasi: HeroThemeKey;
};

export function readAuthShellCache(): AuthShellSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthShellSnapshot>;
    if (
      !parsed ||
      typeof parsed.savedAt !== "number" ||
      !parsed.user ||
      typeof parsed.user.id !== "number"
    ) {
      clearAuthShellCache();
      return null;
    }
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) {
      clearAuthShellCache();
      return null;
    }
    return {
      savedAt: parsed.savedAt,
      user: parsed.user,
      lokasi: parsed.lokasi ?? null,
      bawahan: Array.isArray(parsed.bawahan) ? parsed.bawahan : [],
      atasan: Array.isArray(parsed.atasan) ? parsed.atasan : [],
      hakAkses: parsed.hakAkses ?? null,
      lemburAktif:
        typeof parsed.lemburAktif === "boolean" ? parsed.lemburAktif : true,
      temaAplikasi: normalizeHeroTheme(parsed.temaAplikasi),
    };
  } catch {
    return null;
  }
}

export function writeAuthShellCache(
  snapshot: Omit<AuthShellSnapshot, "savedAt">,
): void {
  try {
    const payload: AuthShellSnapshot = {
      ...snapshot,
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan bila storage penuh atau diblokir oleh mode privat
  }
}

export function clearAuthShellCache(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan kegagalan akses sessionStorage
  }
}
