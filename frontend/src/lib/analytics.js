import { API } from "@/lib/api";

const SESSION_KEY = "ngi_session_id";
let lastTracked = { path: "", at: 0 };

function getSessionId() {
  if (typeof window === "undefined") return "ssr";
  try {
    let existing = window.sessionStorage.getItem(SESSION_KEY);
    if (!existing) {
      existing =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return "anon";
  }
}

export function extractProjectSlug(pathname) {
  const m = pathname.match(/^\/(?:portfolio|work)\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function trackAnalyticsEvent({
  path,
  event_type = "page_view",
  project_slug = null,
}) {
  if (typeof window === "undefined" || !path || path.startsWith("/admin")) return;

  const send = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const payload = {
        session_id: getSessionId(),
        path,
        project_slug: project_slug || undefined,
        event_type,
        referrer: document.referrer || undefined,
        utm_source: params.get("utm_source") || undefined,
        viewport_width: window.innerWidth,
      };
      fetch(`${API}/analytics/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore analytics transport issues silently
    }
  };

  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(send, { timeout: 250 });
  } else {
    window.setTimeout(send, 80);
  }
}

export function trackRouteVisit(pathname) {
  if (!pathname || pathname.startsWith("/admin")) return;
  const now = Date.now();
  if (lastTracked.path === pathname && now - lastTracked.at < 1500) return;
  lastTracked = { path: pathname, at: now };

  const slug = extractProjectSlug(pathname);
  trackAnalyticsEvent({
    path: pathname,
    project_slug: slug,
    event_type: slug ? "project_view" : "page_view",
  });
}
