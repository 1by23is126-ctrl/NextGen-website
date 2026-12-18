import axios from "axios";

const envBackendUrl = process.env.REACT_APP_BACKEND_URL;
const resolvedBase = (
  envBackendUrl && envBackendUrl.trim()
    ? envBackendUrl.trim()
    : "https://nextgen-website-yos5.onrender.com"
).replace(/\/+$/, "");

export const API = `${resolvedBase}/api`;

export const api = axios.create({
  baseURL: API,
  withCredentials: true,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

const PUBLIC_GET_CACHE = new Map();
const CACHE_TTL_MS = 60_000;
const originalGet = api.get.bind(api);

api.get = function cachedGet(url, config = {}) {
  const isPublicCacheable =
    (url.startsWith("/projects") || url.startsWith("/blog") || url === "/stats") &&
    !config.bypassCache;

  if (!isPublicCacheable) {
    return originalGet(url, config);
  }

  const key = `${url}::${JSON.stringify(config.params || {})}`;
  const cached = PUBLIC_GET_CACHE.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.promise;
  }

  const promise = originalGet(url, config).catch((err) => {
    PUBLIC_GET_CACHE.delete(key);
    throw err;
  });
  PUBLIC_GET_CACHE.set(key, { ts: Date.now(), promise });
  return promise;
};

api.interceptors.request.use((config) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("ngi_token") : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function formatApiError(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e)))
      .filter(Boolean)
      .join(" ");
  }
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
