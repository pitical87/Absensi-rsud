import axios, { type InternalAxiosRequestConfig } from "axios";
import { invalidateAllSharedQueries } from "../../hooks/useSharedQuery";
import { clearAuthShellCache } from "../authShellCache";

type RetryableConfig = InternalAxiosRequestConfig & {
  _retryCount?: number;
  _skipAuthRedirect?: boolean;
};

const api = axios.create({
  baseURL: "/api/mobile",
  withCredentials: true,
  timeout: 30000,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

function isTransientGetError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const cfg = error.config as RetryableConfig | undefined;
  if (!cfg || (cfg.method ?? "get").toLowerCase() !== "get") return false;
  // Jangan retry bila server sudah membalas 4xx (401/403/404/422) atau request dibatalkan.
  if (error.code === "ERR_CANCELED") return false;
  const status = error.response?.status;
  if (status && status >= 400 && status < 500) return false;
  // Retry hanya untuk gangguan jaringan sementara, timeout, atau 502/503/504.
  return (
    !error.response ||
    error.code === "ECONNABORTED" ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const cfg = (error as { config?: RetryableConfig })?.config;

    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearAuthShellCache();
      invalidateAllSharedQueries();
      if (!cfg?._skipAuthRedirect && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
      return Promise.reject(error);
    }

    // Retry otomatis 1x khusus GET idempoten pada jaringan lemah/timeout sementara
    if (cfg && isTransientGetError(error) && (cfg._retryCount ?? 0) < 1) {
      cfg._retryCount = (cfg._retryCount ?? 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 800));
      return api(cfg);
    }

    return Promise.reject(error);
  },
);

export default api;
