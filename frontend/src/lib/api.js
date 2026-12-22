const envBackendUrl = process.env.REACT_APP_BACKEND_URL;
export const API_ORIGIN = (
  envBackendUrl && envBackendUrl.trim()
    ? envBackendUrl.trim()
    : "https://nextgen-website-yos5.onrender.com"
).replace(/\/+$/, "");

export const API = `${API_ORIGIN}/api`;

const DEFAULT_TIMEOUT_MS = 20000;
const CACHE_TTL_MS = 30_000;
const PUBLIC_GET_CACHE = new Map();

export function resolveMediaUrl(src) {
  if (!src || typeof src !== "string") return "";
  if (src.startsWith("/api/")) {
    return `${API_ORIGIN}${src}`;
  }
  return src;
}

export function invalidatePublicCache(prefixes = ["/projects", "/blog", "/stats"]) {
  for (const key of Array.from(PUBLIC_GET_CACHE.keys())) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) {
      PUBLIC_GET_CACHE.delete(key);
    }
  }
}

function buildUrl(path, params) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API}${cleanPath}`);
  if (params && typeof params === "object") {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        url.searchParams.set(k, String(v));
      }
    });
  }
  return url.toString();
}

function isCacheablePublicGet(url) {
  return (
    url === "/projects" ||
    url.startsWith("/projects/") ||
    url === "/blog" ||
    url.startsWith("/blog/") ||
    url === "/stats"
  );
}

async function rawRequest(method, url, body, config = {}) {
  const controller = new AbortController();
  const timeoutMs = config.timeout || DEFAULT_TIMEOUT_MS;
  const timer =
    typeof window !== "undefined" ? window.setTimeout(() => controller.abort(), timeoutMs) : null;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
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
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });

    let data;
    if (config.responseType === "blob") {
      data = res.ok ? await res.blob() : await res.json().catch(() => null);
    } else {
      const contentType = res.headers.get("content-type") || "";
      data = contentType.includes("application/json")
        ? await res.json().catch(() => null)
        : await res.text().catch(() => null);
    }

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

function maybeInvalidateForMutation(url) {
  if (url.includes("/projects") || url.includes("/media")) {
    invalidatePublicCache(["/projects", "/stats"]);
  }
  if (url.includes("/blog") || url.includes("/media")) {
    invalidatePublicCache(["/blog"]);
  }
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

    if (url === "/projects" && config.params?.featured === true) {
      const allProjectsPromise = findCachedCollectionEntry("/projects");
      if (allProjectsPromise) {
        return allProjectsPromise.then((res) => ({
          ...res,
          data: Array.isArray(res.data) ? res.data.filter((p) => p.featured) : res.data,
        }));
      }
    }
    if (url.startsWith("/projects/") && url.length > "/projects/".length && !config.params?.preview) {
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
    maybeInvalidateForMutation(url);
    return rawRequest("POST", url, data, config);
  },

  put(url, data, config = {}) {
    maybeInvalidateForMutation(url);
    return rawRequest("PUT", url, data, config);
  },

  patch(url, data, config = {}) {
    maybeInvalidateForMutation(url);
    return rawRequest("PATCH", url, data, config);
  },

  delete(url, config = {}) {
    maybeInvalidateForMutation(url);
    return rawRequest("DELETE", url, undefined, config);
  },
};

export function formatApiError(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (typeof detail === "object" && !Array.isArray(detail)) {
    if (typeof detail.message === "string") return detail.message;
    if (typeof detail.msg === "string") return detail.msg;
  }
  if (Array.isArray(detail)) {
    return detail
      .map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e)))
      .filter(Boolean)
      .join(" ");
  }
  return String(detail);
}
