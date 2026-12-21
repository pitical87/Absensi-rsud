import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  me as fetchMe,
  logout as apiLogout,
} from "../utils/api/Authentication";
import { getDashboard } from "../utils/api/Dashboard";
import { useNavigate } from "react-router";
import {
  invalidateAllSharedQueries,
  prefetchSharedQuery,
} from "../hooks/useSharedQuery";
import {
  clearAuthShellCache,
  readAuthShellCache,
  writeAuthShellCache,
} from "../utils/authShellCache";
import { normalizeHeroTheme, type HeroThemeKey } from "../types/TemaType";
import {
  AuthContext,
  type AuthContextType,
  type Bawahan,
  type HakAkses,
  type Lokasi,
  type Permission,
  type User,
} from "./AuthContext";

function resolusiLemburAktif(
  lemburAktifApi: unknown,
  hakAkses?: HakAkses | null,
): boolean {
  if (typeof lemburAktifApi === "boolean") {
    return lemburAktifApi;
  }
  if (hakAkses) {
    const punyaHakAtasanLain =
      hakAkses.verifikasi_logbook ||
      hakAkses.buat_jadwal ||
      hakAkses.verifikasi_ijin ||
      hakAkses.verifikasi_perubahan_jadwal;
    if (punyaHakAtasanLain && hakAkses.verifikasi_lembur === false) {
      return false;
    }
  }
  return true;
}

function isPublicAuthPath(): boolean {
  const path = window.location.pathname;
  return path === "/login" || path === "/register";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialShell] = useState(() =>
    isPublicAuthPath() ? null : readAuthShellCache(),
  );
  const [user, setUserState] = useState<User | null>(
    () => initialShell?.user ?? null,
  );

  const setUser = useCallback((nextUser: User | null) => {
    setUserState((prev) => {
      if (!nextUser || (prev && prev.id !== nextUser.id)) {
        clearAuthShellCache();
        invalidateAllSharedQueries();
      }
      return nextUser;
    });
  }, []);
  const [lokasi, setLokasi] = useState<Lokasi | null>(
    () => initialShell?.lokasi ?? null,
  );
  const [loading, setLoading] = useState(
    () => !isPublicAuthPath() && !initialShell,
  );
  const isDokter = /\bdokter\b/i.test((user?.profesi?.nama ?? "").trim());
  const [bawahan, setBawahan] = useState<Bawahan[] | null>(
    () => initialShell?.bawahan ?? [],
  );
  const [atasan, setAtasan] = useState<Bawahan[] | null>(
    () => initialShell?.atasan ?? [],
  );
  const [hakAkses, setHakAkses] = useState<HakAkses | null>(
    () => initialShell?.hakAkses ?? null,
  );
  const [lemburAktif, setLemburAktif] = useState(
    () => initialShell?.lemburAktif ?? true,
  );
  const [temaAplikasi, setTemaAplikasi] = useState<HeroThemeKey>(
    () => initialShell?.temaAplikasi ?? "default",
  );

  const can = useCallback(
    (permission: Permission) => {
      if (!user) return false;
      if (permission === "approve.lembur" && !lemburAktif) {
        return false;
      }
      if (user.role === "admin") return true;
      const hasRealBawahan = (bawahan ?? []).some((b) => b.id !== user.id);
      if (!hasRealBawahan) return false;
      switch (permission) {
        case "jadwal.kelola":
          return hakAkses?.buat_jadwal ?? false;
        case "approve.izin":
          return hakAkses?.verifikasi_ijin ?? false;
        case "approve.lembur":
          return hakAkses?.verifikasi_lembur ?? false;
        case "approve.jadwal":
          return hakAkses?.verifikasi_perubahan_jadwal ?? false;
        case "approve.lupa_absen":
          return (
            hakAkses?.verifikasi_lupa_absen ??
            hakAkses?.verifikasi_ijin ??
            false
          );
        default:
          return true;
      }
    },
    [user, bawahan, hakAkses, lemburAktif],
  );

  const navigate = useNavigate();

  const applyMeResponse = useCallback(
    (res: Awaited<ReturnType<typeof fetchMe>>) => {
      const nextBawahan = res.bawahan ?? [];
      const nextAtasan = res.atasan_langsung ?? res.atasan ?? [];
      const nextHakAkses = res.hak_akses ?? null;
      const nextLemburAktif = resolusiLemburAktif(
        res.lembur_aktif,
        nextHakAkses,
      );
      const nextTemaAplikasi = normalizeHeroTheme(res.tema_aplikasi);

      setUserState((prev) => {
        if (prev && prev.id !== res.user.id) {
          invalidateAllSharedQueries();
        }
        return res.user;
      });
      setLokasi(res.lokasi);
      setBawahan(nextBawahan);
      setAtasan(nextAtasan);
      setHakAkses(nextHakAkses);
      setLemburAktif(nextLemburAktif);
      setTemaAplikasi(nextTemaAplikasi);

      writeAuthShellCache({
        user: res.user,
        lokasi: res.lokasi,
        bawahan: nextBawahan,
        atasan: nextAtasan,
        hakAkses: nextHakAkses,
        lemburAktif: nextLemburAktif,
        temaAplikasi: nextTemaAplikasi,
      });
    },
    [],
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetchMe();
      if (res.sukses) {
        applyMeResponse(res);
      }
    } catch {
      // Abaikan kegagalan jaringan sementara saat sinkronisasi ulang
    }
  }, [applyMeResponse]);

  useEffect(() => {
    if (isPublicAuthPath()) return;

    let aktif = true;

    // Hilangkan waterfall /me -> /dashboard pada halaman utama: mulai prefetch
    // /dashboard secara paralel (aman karena server tetap memvalidasi HttpOnly cookie).
    if (window.location.pathname === "/") {
      prefetchSharedQuery("dashboard", getDashboard).catch(() => {});
    }

    fetchMe()
      .then((res) => {
        if (!aktif) return;
        if (res.sukses) {
          applyMeResponse(res);
        } else {
          clearAuthShellCache();
          invalidateAllSharedQueries();
          setUser(null);
        }
      })
      .catch(() => {
        if (aktif) {
          clearAuthShellCache();
          invalidateAllSharedQueries();
          setUser(null);
        }
      })
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [applyMeResponse, setUser]);

  const logout = async () => {
    try {
      await apiLogout();
    } finally {
      clearAuthShellCache();
      invalidateAllSharedQueries();
      setUser(null);
      setLokasi(null);
      setBawahan([]);
      setAtasan([]);
      setHakAkses(null);
      setTemaAplikasi("default");
      navigate("/login");
    }
  };

  const value: AuthContextType = {
    user,
    lokasi,
    isAuthenticated: !!user,
    isDokter,
    loading,
    setLokasi,
    setUser,
    logout,
    can,
    refreshAuth,
    bawahan,
    setBawahan,
    atasan,
    setAtasan,
    hakAkses,
    setHakAkses,
    lemburAktif,
    setLemburAktif,
    temaAplikasi,
    setTemaAplikasi,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
