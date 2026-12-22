const envBackendUrl = process.env.REACT_APP_BACKEND_URL;
const resolvedBase = (
  envBackendUrl && envBackendUrl.trim()
    ? envBackendUrl.trim()
    : "https://nextgen-website-yos5.onrender.com"
).replace(/\/+$/, "");

export const API = `${resolvedBase}/api`;

const DEFAULT_TIMEOUT_MS = 15000;
const CACHE_TTL_MS = 60_000;
const PUBLIC_GET_CACHE = new Map();

function buildUrl(path, params) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API}${cleanPath}`);
  if (params && typeof params === "object") {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        url.searchParams.set(k, String(v));
      }
    });
  }
  return url.toString();
}

function isCacheablePublicGet(url) {
  return url.startsWith("/projects") || url.startsWith("/blog") || url === "/stats";
}

async function rawRequest(method, url, body, config = {}) {
  const controller = new AbortController();
  const timeoutMs = config.timeout || DEFAULT_TIMEOUT_MS;
  const timer = typeof window !== "undefined" ? window.setTimeout(() => controller.abort(), timeoutMs) : null;

  const headers = {
    "Content-Type": "application/json",
    ...(config.headers || {}),
  };

  const token = typeof window !== "undefined" ? localStorage.getItem("ngi_token") : null;
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(buildUrl(url, config.params), {
      method,
      headers,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    if (!res.ok) {
      const err = new Error(`Request failed with status ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }

    return { data, status: res.status, headers: res.headers };
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

function findCachedCollectionEntry(prefix) {
  const entry = PUBLIC_GET_CACHE.get(`${prefix}::{}`);
  if (entry && Date.now() - entry.ts < CACHE_TTL_MS) {
    return entry.promise;
  }
  return null;
}

export const api = {
  get(url, config = {}) {
    if (!isCacheablePublicGet(url) || config.bypassCache) {
      return rawRequest("GET", url, undefined, config);
    }

    const key = `${url}::${JSON.stringify(config.params || {})}`;
    const cached = PUBLIC_GET_CACHE.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.promise;
    }

    // Reuse full /projects cache for ?featured=true or /projects/:slug when available
    if (url === "/projects" && config.params?.featured === true) {
      const allProjectsPromise = findCachedCollectionEntry("/projects");
      if (allProjectsPromise) {
        return allProjectsPromise.then((res) => ({
          ...res,
          data: Array.isArray(res.data) ? res.data.filter((p) => p.featured) : res.data,
        }));
      }
    }
    if (url.startsWith("/projects/") && url.length > "/projects/".length) {
      const slug = url.slice("/projects/".length);
      const allProjectsPromise = findCachedCollectionEntry("/projects");
      if (allProjectsPromise) {
        return allProjectsPromise.then((res) => {
          const match = Array.isArray(res.data) ? res.data.find((p) => p.slug === slug) : null;
          if (match) return { ...res, data: match };
          return rawRequest("GET", url, undefined, config);
        });
      }
    }
    if (url.startsWith("/blog/") && url.length > "/blog/".length) {
      const slug = url.slice("/blog/".length);
      const allBlogPromise = findCachedCollectionEntry("/blog");
      if (allBlogPromise) {
        return allBlogPromise.then((res) => {
          const match = Array.isArray(res.data) ? res.data.find((p) => p.slug === slug) : null;
          if (match) return { ...res, data: match };
          return rawRequest("GET", url, undefined, config);
        });
      }
    }

    const promise = rawRequest("GET", url, undefined, config).catch((err) => {
      PUBLIC_GET_CACHE.delete(key);
      throw err;
    });
    PUBLIC_GET_CACHE.set(key, { ts: Date.now(), promise });
    return promise;
  },

  post(url, data, config = {}) {
    if (url.startsWith("/blog")) {
      for (const k of PUBLIC_GET_CACHE.keys()) {
        if (k.startsWith("/blog")) PUBLIC_GET_CACHE.delete(k);
      }
    }
    return rawRequest("POST", url, data, config);
  },

  put(url, data, config = {}) {
    if (url.startsWith("/blog")) {
      for (const k of PUBLIC_GET_CACHE.keys()) {
        if (k.startsWith("/blog")) PUBLIC_GET_CACHE.delete(k);
      }
    }
    return rawRequest("PUT", url, data, config);
  },

  patch(url, data, config = {}) {
    return rawRequest("PATCH", url, data, config);
  },

  delete(url, config = {}) {
    if (url.startsWith("/blog")) {
      for (const k of PUBLIC_GET_CACHE.keys()) {
        if (k.startsWith("/blog")) PUBLIC_GET_CACHE.delete(k);
      }
    }
    return rawRequest("DELETE", url, undefined, config);
  },
};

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
