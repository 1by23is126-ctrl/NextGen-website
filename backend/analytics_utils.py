"""
Privacy-respecting website analytics collection, bot filtering, and real-time
MongoDB/SQLite aggregation for the NextGen Interiors Admin Command Centre.
"""

from __future__ import annotations

import hashlib
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

BOT_UA_RE = re.compile(
    r"(bot|crawler|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|"
    r"uptimerobot|curl|python-requests|wget|go-http-client|facebookexternalhit|"
    r"whatsapp|preview|Bytespider|AhrefsBot|SemrushBot)",
    re.IGNORECASE,
)

SEARCH_HOSTS = ("google.", "bing.", "duckduckgo.", "yahoo.", "baidu.", "yandex.")
SOCIAL_HOSTS = ("instagram.", "facebook.", "fb.", "linkedin.", "pinterest.", "youtube.", "t.co", "twitter.", "x.com")


def is_bot_user_agent(ua: Optional[str]) -> bool:
    if not ua or len(ua.strip()) < 8:
        return True
    return bool(BOT_UA_RE.search(ua))


def compute_visitor_hash(client_ip: str, user_agent: str, salt: str) -> str:
    month_key = datetime.now(timezone.utc).strftime("%Y-%m")
    raw = f"{client_ip}:{user_agent}:{month_key}:{salt[:16]}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]


def classify_referrer(referrer: Optional[str], utm_source: Optional[str], own_hosts: Tuple[str, ...]) -> str:
    if utm_source:
        u = utm_source.lower().strip()
        if any(s in u for s in ("ig", "insta", "fb", "meta", "linkedin", "pin", "social")):
            return "social"
        if any(s in u for s in ("google", "bing", "cpc", "search")):
            return "organic"
    if not referrer:
        return "direct"
    try:
        host = (urlparse(referrer).hostname or "").lower()
    except Exception:
        return "direct"
    if not host:
        return "direct"
    if any(own and own in host for own in own_hosts):
        return "internal"
    if any(s in host for s in SEARCH_HOSTS):
        return "organic"
    if any(s in host for s in SOCIAL_HOSTS):
        return "social"
    return "referral"


def classify_device(viewport_width: Optional[int], user_agent: str) -> str:
    if viewport_width is not None:
        if viewport_width < 768:
            return "mobile"
        if viewport_width < 1024:
            return "tablet"
        return "desktop"
    ua = (user_agent or "").lower()
    if "ipad" in ua or "tablet" in ua:
        return "tablet"
    if "mobile" in ua or "iphone" in ua or "android" in ua:
        return "mobile"
    return "desktop"


def parse_iso_dt(value: Optional[str]) -> Optional[datetime]:
    if not value or not isinstance(value, str):
        return None
    try:
        cleaned = value.strip()
        if cleaned.endswith("Z"):
            cleaned = cleaned[:-1] + "+00:00"
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def resolve_date_bounds(
    range_key: str, date_from: Optional[str], date_to: Optional[str]
) -> Tuple[datetime, datetime, str]:
    now = datetime.now(timezone.utc)
    end_dt = now
    key = (range_key or "30d").lower().strip()

    if key == "today":
        start_dt = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif key == "7d":
        start_dt = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)
    elif key == "90d":
        start_dt = (now - timedelta(days=89)).replace(hour=0, minute=0, second=0, microsecond=0)
    elif key == "ytd":
        start_dt = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    elif key == "custom" and date_from and date_to:
        parsed_from = parse_iso_dt(f"{date_from}T00:00:00+00:00")
        parsed_to = parse_iso_dt(f"{date_to}T23:59:59+00:00")
        if parsed_from and parsed_to and parsed_from <= parsed_to:
            start_dt, end_dt = parsed_from, parsed_to
        else:
            start_dt = (now - timedelta(days=29)).replace(hour=0, minute=0, second=0, microsecond=0)
            key = "30d"
    else:
        key = "30d"
        start_dt = (now - timedelta(days=29)).replace(hour=0, minute=0, second=0, microsecond=0)

    return start_dt, end_dt, key


async def aggregate_dashboard(
    db: Any,
    range_key: str = "30d",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc)
    start_dt, end_dt, resolved_key = resolve_date_bounds(range_key, date_from, date_to)

    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = (now - timedelta(days=29)).replace(hour=0, minute=0, second=0, microsecond=0)

    projects_list = await db.projects.find({}, {"_id": 0}).to_list(length=500)
    project_by_slug = {p.get("slug"): p for p in projects_list if p.get("slug")}
    published_projects = sum(1 for p in projects_list if p.get("status", "published") == "published")
    draft_projects = sum(1 for p in projects_list if p.get("status") == "draft")

    six_months_ago_iso = (now - timedelta(days=190)).isoformat()
    leads_list = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=5000)
    events_list = (
        await db.analytics_events.find({"timestamp": {"$gte": six_months_ago_iso}}, {"_id": 0})
        .sort("timestamp", -1)
        .to_list(length=100000)
    )

    # All-time & rolling visitor counts
    all_views = 0
    all_unique = set()
    today_unique = set()
    week_unique = set()
    month_unique = set()

    # Selected range aggregations
    range_views = 0
    range_unique = set()
    daily_views: Dict[str, int] = defaultdict(int)
    daily_visitors: Dict[str, set] = defaultdict(set)
    monthly_views: Dict[str, int] = defaultdict(int)
    monthly_visitors: Dict[str, set] = defaultdict(set)
    page_views_counter: Counter = Counter()
    page_visitors_map: Dict[str, set] = defaultdict(set)
    proj_views_counter: Counter = Counter()
    proj_visitors_map: Dict[str, set] = defaultdict(set)
    source_visitors: Counter = Counter()
    device_counter: Counter = Counter()

    for ev in events_list:
        ev_type = ev.get("event_type", "page_view")
        if ev_type not in ("page_view", "project_view"):
            continue
        ts = parse_iso_dt(ev.get("timestamp"))
        if ts is None:
            continue
        vhash = ev.get("visitor_hash") or ev.get("session_id") or ev.get("id")
        all_views += 1
        all_unique.add(vhash)
        if ts >= today_start:
            today_unique.add(vhash)
        if ts >= week_start:
            week_unique.add(vhash)
        if ts >= month_start:
            month_unique.add(vhash)

        # Monthly rollup across last 6 months regardless of short filter
        month_bucket = ts.strftime("%Y-%m")
        monthly_views[month_bucket] += 1
        monthly_visitors[month_bucket].add(vhash)

        if start_dt <= ts <= end_dt:
            range_views += 1
            range_unique.add(vhash)
            day_key = ts.strftime("%Y-%m-%d")
            daily_views[day_key] += 1
            daily_visitors[day_key].add(vhash)

            path = ev.get("path") or "/"
            page_views_counter[path] += 1
            page_visitors_map[path].add(vhash)

            pslug = ev.get("project_slug")
            if pslug:
                proj_views_counter[pslug] += 1
                proj_visitors_map[pslug].add(vhash)

            ref_src = ev.get("referrer_source") or "direct"
            if ref_src == "internal":
                ref_src = "direct"
            source_visitors[ref_src] += 1
            device_counter[ev.get("device_type") or "desktop"] += 1

    # Lead & consultation metrics
    daily_leads: Dict[str, int] = defaultdict(int)
    monthly_leads: Dict[str, int] = defaultdict(int)
    leads_status_counter: Counter = Counter()
    leads_source_counter: Counter = Counter()
    range_leads_count = 0

    for lead in leads_list:
        raw_status = lead.get("status", "new")
        norm_status = "scheduled" if raw_status == "qualified" else raw_status
        leads_status_counter[norm_status] += 1
        src = lead.get("source") or "contact"
        leads_source_counter[src] += 1
        ts = parse_iso_dt(lead.get("created_at"))
        if ts:
            monthly_leads[ts.strftime("%Y-%m")] += 1
            if start_dt <= ts <= end_dt:
                range_leads_count += 1
                daily_leads[ts.strftime("%Y-%m-%d")] += 1

    total_consultations = len(leads_list)
    new_enquiries = sum(1 for l in leads_list if l.get("status") == "new")
    pending_consultations = sum(
        1 for l in leads_list if l.get("status") in ("new", "contacted", "scheduled", "qualified")
    )
    conversion_rate = round((range_leads_count / len(range_unique)) * 100, 2) if range_unique else 0.0

    # Build contiguous daily timeline for selected range
    traffic_series: List[Dict[str, Any]] = []
    cursor_day = start_dt.replace(hour=0, minute=0, second=0, microsecond=0)
    end_day = end_dt.replace(hour=0, minute=0, second=0, microsecond=0)
    while cursor_day <= end_day:
        k = cursor_day.strftime("%Y-%m-%d")
        traffic_series.append({
            "date": k,
            "label": cursor_day.strftime("%d %b"),
            "views": daily_views.get(k, 0),
            "visitors": len(daily_visitors.get(k, ())),
            "leads": daily_leads.get(k, 0),
        })
        cursor_day += timedelta(days=1)

    # Contiguous 6-month rollup
    monthly_series: List[Dict[str, Any]] = []
    cur_y, cur_m = now.year, now.month
    month_keys = []
    for _ in range(6):
        month_keys.append((cur_y, cur_m))
        cur_m -= 1
        if cur_m == 0:
            cur_m = 12
            cur_y -= 1
    for y, m in reversed(month_keys):
        mk = f"{y:04d}-{m:02d}"
        dt_m = datetime(y, m, 1, tzinfo=timezone.utc)
        monthly_series.append({
            "month": mk,
            "label": dt_m.strftime("%b %Y"),
            "views": monthly_views.get(mk, 0),
            "visitors": len(monthly_visitors.get(mk, ())),
            "leads": monthly_leads.get(mk, 0),
        })

    top_pages = [
        {
            "path": path,
            "views": views,
            "visitors": len(page_visitors_map[path]),
        }
        for path, views in page_views_counter.most_common(8)
    ]

    top_projects = []
    for slug, views in proj_views_counter.most_common(8):
        proj = project_by_slug.get(slug, {})
        top_projects.append({
            "slug": slug,
            "title": proj.get("title") or slug,
            "views": views,
            "visitors": len(proj_visitors_map[slug]),
        })

    return {
        "range": resolved_key,
        "from": start_dt.strftime("%Y-%m-%d"),
        "to": end_dt.strftime("%Y-%m-%d"),
        "kpis": {
            "total_views": all_views,
            "unique_visitors": len(all_unique),
            "range_views": range_views,
            "range_visitors": len(range_unique),
            "today_visitors": len(today_unique),
            "weekly_visitors": len(week_unique),
            "monthly_visitors": len(month_unique),
            "total_consultations": total_consultations,
            "pending_consultations": pending_consultations,
            "new_enquiries": new_enquiries,
            "range_leads": range_leads_count,
            "published_projects": published_projects,
            "draft_projects": draft_projects,
            "conversion_rate": conversion_rate,
        },
        "traffic_series": traffic_series,
        "monthly_series": monthly_series,
        "top_pages": top_pages,
        "top_projects": top_projects,
        "traffic_sources": [
            {"source": src, "count": cnt}
            for src, cnt in source_visitors.most_common()
        ],
        "devices": [
            {"device": dev, "count": device_counter.get(dev, 0)}
            for dev in ("desktop", "mobile", "tablet")
        ],
        "leads_by_status": [
            {"status": st, "count": leads_status_counter.get(st, 0)}
            for st in ("new", "contacted", "scheduled", "completed", "closed")
        ],
        "leads_by_source": [
            {"source": src, "count": cnt}
            for src, cnt in leads_source_counter.most_common()
        ],
        "recent_leads": leads_list[:5],
    }
