import { useEffect, useState } from "react";

type Entry<T> = {
  inFlight: Promise<T> | null;
  data: T | null;
  loadedAt: number;
};

const store = new Map<string, Entry<unknown>>();
const DEFAULT_TTL_MS = 30_000;

function get<T>(key: string): Entry<T> | undefined {
  return store.get(key) as Entry<T> | undefined;
}

export function seedSharedQuery<T>(key: string, data: T): void {
  const existing = get<T>(key);
  store.set(key, {
    inFlight: existing?.inFlight ?? null,
    data,
    loadedAt: Date.now(),
  } as Entry<unknown>);
}

/**
 * Ambil data dari cache in-memory bila masih segar (dalam batas TTL).
 */
export function getCachedSharedQuery<T>(
  key: string,
  ttl = DEFAULT_TTL_MS,
): T | null {
  const entry = get<T>(key);
  if (entry?.data && Date.now() - entry.loadedAt < ttl) {
    return entry.data;
  }
  return null;
}

/**
 * Ambil snapshot terakhir dari cache in-memory meskipun sudah melewati TTL
 * (untuk tampilan stale-while-revalidate instan saat modal/halaman dibuka ulang).
 */
export function getStaleSharedQuery<T>(key: string): T | null {
  return get<T>(key)?.data ?? null;
}

/**
 * Mulai atau gabung ke request in-memory yang sedang berjalan agar
 * tidak terjadi request duplikat maupun waterfall.
 */
export function prefetchSharedQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl = DEFAULT_TTL_MS,
): Promise<T> {
  const existing = get<T>(key);
  if (existing?.data && Date.now() - existing.loadedAt < ttl) {
    return Promise.resolve(existing.data);
  }
  if (existing?.inFlight) {
    return existing.inFlight;
  }

  const entry: Entry<T> = {
    inFlight: null,
    data: existing?.data ?? null,
    loadedAt: existing?.loadedAt ?? 0,
  };
  store.set(key, entry as Entry<unknown>);

  entry.inFlight = fetcher().then(
    (val) => {
      entry.data = val;
      entry.loadedAt = Date.now();
      entry.inFlight = null;
      return val;
    },
    (err) => {
      entry.inFlight = null;
      throw err;
    },
  );

  return entry.inFlight;
}

export function invalidateSharedQuery(...keys: string[]): void {
  for (const key of keys) {
    store.delete(key);
  }
}

export function invalidateDashboardQueries(): void {
  invalidateSharedQuery(
    "dashboard",
    "status",
    "riwayat",
    "jadwal",
    "izin_today",
    "lupa_absen_cek",
    "statistik",
    "approval_totals",
    "simrs_ringkasan",
  );
}

/**
 * Hapus seluruh cache query in-memory (wajib dipanggil saat logout / 401
 * agar tidak ada data pengguna atau data klinis SIMRS yang tersisa).
 */
export function invalidateAllSharedQueries(): void {
  store.clear();
}

export type SharedQueryOptions = { ttl?: number; enabled?: boolean };

export default function useSharedQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: SharedQueryOptions = {},
): { data: T | null; loading: boolean } {
  const { ttl = DEFAULT_TTL_MS, enabled = true } = options;

  const current = get<T>(key);
  const [data, setData] = useState<T | null>(
    enabled && current?.data ? current.data : null,
  );
  const [loading, setLoading] = useState(
    enabled ? !(current?.data ?? null) : false,
  );

  useEffect(() => {
    if (!enabled) return;

    let aktif = true;

    const finish = (val: T) => {
      if (aktif) {
        setData(val);
        setLoading(false);
      }
    };
    const fail = () => {
      if (aktif) setLoading(false);
    };

    const entry = get<T>(key);
    const cached = entry?.data ?? null;
    const cachedAt = entry?.loadedAt ?? 0;

    // Stale-while-revalidate: bila data lama masih ada di memori, tampilkan segera
    // sambil memperbarui diam-diam di background bila TTL sudah lewat.
    if (cached && Date.now() - cachedAt < ttl) {
      Promise.resolve().then(() => finish(cached));
    } else {
      if (cached) {
        Promise.resolve().then(() => finish(cached));
      }
      prefetchSharedQuery(key, fetcher, ttl).then(finish, fail);
    }

    return () => {
      aktif = false;
    };
  }, [key, enabled, fetcher, ttl]);

  return { data, loading };
}
