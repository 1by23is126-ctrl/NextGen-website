import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Calendar,
  Eye,
  FolderCheck,
  Inbox,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import {
  ADMIN_BTN_GOLD,
  ADMIN_BTN_OUTLINE,
  ADMIN_INPUT,
  ADMIN_PLAYFAIR,
  ADMIN_SURFACE,
  AdminPageHeader,
} from "@/components/admin/AdminUI";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
  { key: "custom", label: "Custom" },
];

const SOURCE_COLORS = ["#C8A46A", "#8AA2B3", "#A89F91", "#6E8B74", "#735929"];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#141311] border border-[#2E2A24] px-3.5 py-2.5 rounded-[2px] shadow-xl text-xs">
      <div className="text-[#C8A46A] font-semibold tracking-[0.14em] uppercase mb-1.5">
        {label}
      </div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5 text-[#F5F2EB]">
          <span className="text-[#A89F91] capitalize">{entry.name}:</span>
          <span className="font-semibold tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, sub, highlight = false }) {
  return (
    <div className={`${ADMIN_SURFACE} p-5 flex flex-col justify-between`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A89F91]">
          {label}
        </span>
        <Icon size={15} className={highlight ? "text-[#C8A46A]" : "text-[#6E6559]"} />
      </div>
      <div
        style={ADMIN_PLAYFAIR}
        className={`mt-3 text-3xl sm:text-4xl font-normal tabular-nums ${
          highlight ? "text-[#C8A46A]" : "text-[#F5F2EB]"
        }`}
      >
        {value}
      </div>
      {sub && <div className="mt-2 text-xs text-[#A89F91]">{sub}</div>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState("30d");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(
    async (r = range, fromVal = dateFrom, toVal = dateTo) => {
      setLoading(true);
      try {
        const params = { range: r };
        if (r === "custom" && fromVal && toVal) {
          params.date_from = fromVal;
          params.date_to = toVal;
        }
        const res = await api.get("/admin/dashboard", { params });
        setData(res.data);
      } catch (err) {
        toast.error(formatApiError(err.response?.data?.detail) || "Could not load dashboard analytics");
      } finally {
        setLoading(false);
      }
    },
    [range, dateFrom, dateTo],
  );

  useEffect(() => {
    if (range !== "custom") {
      loadDashboard(range);
    }
  }, [range, loadDashboard]);

  const kpis = data?.kpis || {};
  const deviceTotal = (data?.devices || []).reduce((acc, d) => acc + d.count, 0);

  return (
    <div className="p-6 md:p-8 lg:p-10" data-testid="admin-dashboard-page">
      <AdminPageHeader
        eyebrow="Executive Overview"
        title="Studio Command Centre"
        subtitle="Live website activity, consultation pipeline, and portfolio visibility backed directly by your database."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                data-testid={`dash-range-${r.key}`}
                className={`px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] rounded-[2px] border transition-colors ${
                  range === r.key
                    ? "bg-[#C8A46A] text-[#0C0B0A] border-[#C8A46A]"
                    : "bg-[#141311] text-[#A89F91] border-[#26231F] hover:border-[#C8A46A]/60 hover:text-[#F5F2EB]"
                }`}
              >
                {r.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => loadDashboard(range, dateFrom, dateTo)}
              aria-label="Refresh analytics"
              className={ADMIN_BTN_OUTLINE}
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        }
      />

      {range === "custom" && (
        <div className={`${ADMIN_SURFACE} p-4 mb-6 flex flex-wrap items-end gap-4`}>
          <div>
            <label htmlFor="dash-from" className="block text-[10px] uppercase tracking-[0.2em] text-[#A89F91] mb-1.5">
              From Date
            </label>
            <input
              id="dash-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={ADMIN_INPUT}
            />
          </div>
          <div>
            <label htmlFor="dash-to" className="block text-[10px] uppercase tracking-[0.2em] text-[#A89F91] mb-1.5">
              To Date
            </label>
            <input
              id="dash-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={ADMIN_INPUT}
            />
          </div>
          <button
            type="button"
            disabled={!dateFrom || !dateTo}
            onClick={() => loadDashboard("custom", dateFrom, dateTo)}
            className={ADMIN_BTN_GOLD}
          >
            <Calendar size={13} />
            <span>Apply Range</span>
          </button>
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          icon={Eye}
          label="Website Views (Range / Total)"
          value={loading && !data ? "—" : `${kpis.range_views ?? 0}`}
          sub={`All-time recorded views: ${kpis.total_views ?? 0}`}
          highlight
        />
        <KpiCard
          icon={Users}
          label="Unique Visitors"
          value={loading && !data ? "—" : `${kpis.range_visitors ?? 0}`}
          sub={`Today: ${kpis.today_visitors ?? 0} · 7D: ${kpis.weekly_visitors ?? 0} · 30D: ${kpis.monthly_visitors ?? 0}`}
        />
        <KpiCard
          icon={Inbox}
          label="Consultations & Enquiries"
          value={loading && !data ? "—" : `${kpis.total_consultations ?? 0}`}
          sub={`${kpis.new_enquiries ?? 0} new · ${kpis.pending_consultations ?? 0} active pipeline`}
        />
        <KpiCard
          icon={TrendingUp}
          label="Conversion & Portfolio"
          value={loading && !data ? "—" : `${kpis.conversion_rate ?? 0}%`}
          sub={`${kpis.published_projects ?? 0} published · ${kpis.draft_projects ?? 0} draft residences`}
        />
      </div>

      {/* Traffic & Consultations Over Time + Monthly Trends */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        <div className={`${ADMIN_SURFACE} p-6 xl:col-span-8 min-w-0`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                Traffic & Consultations Timeline
              </div>
              <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
                Daily Views, Unique Visitors & Enquiries
              </h2>
            </div>
            <span className="text-xs text-[#6E6559]">
              {data?.from} &mdash; {data?.to}
            </span>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data?.traffic_series || []} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="ngiViewsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C8A46A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C8A46A" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#26231F" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#6E6559" fontSize={11} tickLine={false} />
                <YAxis stroke="#6E6559" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Page Views"
                  stroke="#C8A46A"
                  strokeWidth={2}
                  fill="url(#ngiViewsFill)"
                />
                <Line
                  type="monotone"
                  dataKey="visitors"
                  name="Unique Visitors"
                  stroke="#8AA2B3"
                  strokeWidth={2}
                  dot={false}
                />
                <Bar dataKey="leads" name="Consultations" fill="#E4C991" barSize={10} radius={[2, 2, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`${ADMIN_SURFACE} p-6 xl:col-span-4 min-w-0`}>
          <div className="mb-5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
              6-Month Cadence
            </div>
            <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
              Monthly Visitor Trends
            </h2>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthly_series || []} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#26231F" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#6E6559" fontSize={11} tickLine={false} />
                <YAxis stroke="#6E6559" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="visitors" name="Visitors" fill="#C8A46A" radius={[2, 2, 0, 0]} />
                <Bar dataKey="leads" name="Enquiries" fill="#8AA2B3" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Middle Analytical Row: Most Viewed Projects, Traffic Sources, Devices, Top Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className={`${ADMIN_SURFACE} p-6 lg:col-span-5 min-w-0`}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                Portfolio Engagement
              </div>
              <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
                Most Viewed Projects
              </h2>
            </div>
            <Link
              to="/admin/projects"
              className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A46A] hover:underline inline-flex items-center gap-1"
            >
              <span>Manage</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>

          {!data?.top_projects?.length ? (
            <p className="py-10 text-sm text-[#6E6559]">
              No project page views recorded in this date window yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.top_projects.map((p) => {
                const maxViews = Math.max(...data.top_projects.map((x) => x.views), 1);
                const pct = Math.round((p.views / maxViews) * 100);
                return (
                  <div key={p.slug}>
                    <div className="flex items-baseline justify-between text-sm mb-1.5">
                      <span className="text-[#F5F2EB] font-medium truncate pr-4">{p.title}</span>
                      <span className="text-xs text-[#A89F91] tabular-nums shrink-0">
                        {p.views} views &middot; {p.visitors} unique
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1B1916] rounded-[2px] overflow-hidden">
                      <div className="h-full bg-[#C8A46A]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`${ADMIN_SURFACE} p-6 lg:col-span-4 min-w-0`}>
          <div className="mb-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
              Acquisition & Devices
            </div>
            <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
              Sources & Desktop vs Mobile
            </h2>
          </div>

          <div className="h-[150px] w-full flex items-center">
            {!data?.traffic_sources?.length ? (
              <div className="text-sm text-[#6E6559]">No traffic source events recorded yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.traffic_sources}
                    dataKey="count"
                    nameKey="source"
                    innerRadius={38}
                    outerRadius={58}
                    paddingAngle={2}
                  >
                    {data.traffic_sources.map((entry, idx) => (
                      <Cell key={entry.source} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="flex flex-wrap gap-3 mb-5">
            {(data?.traffic_sources || []).map((s, idx) => (
              <div key={s.source} className="inline-flex items-center gap-1.5 text-xs text-[#A89F91] capitalize">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }}
                />
                <span>{s.source}</span>
                <span className="text-[#F5F2EB] font-semibold tabular-nums">{s.count}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#26231F] space-y-2.5">
            {(data?.devices || []).map((d) => {
              const pct = deviceTotal > 0 ? Math.round((d.count / deviceTotal) * 100) : 0;
              return (
                <div key={d.device} className="flex items-center gap-3 text-xs">
                  <span className="w-16 uppercase tracking-[0.16em] text-[#A89F91]">{d.device}</span>
                  <div className="flex-1 h-1.5 bg-[#1B1916] rounded-[2px] overflow-hidden">
                    <div className="h-full bg-[#8AA2B3]" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-12 text-right tabular-nums text-[#F5F2EB]">
                    {d.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`${ADMIN_SURFACE} p-6 lg:col-span-3 min-w-0`}>
          <div className="mb-5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
              Navigation
            </div>
            <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
              Most Visited Pages
            </h2>
          </div>

          {!data?.top_pages?.length ? (
            <p className="py-10 text-sm text-[#6E6559]">No page views recorded in range.</p>
          ) : (
            <div className="divide-y divide-[#26231F]">
              {data.top_pages.map((pg) => (
                <div key={pg.path} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#F5F2EB] truncate font-mono">{pg.path}</span>
                  <span className="text-[#C8A46A] font-semibold tabular-nums shrink-0">
                    {pg.views}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pipeline Status & Recent Enquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${ADMIN_SURFACE} p-6 lg:col-span-4 min-w-0`}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                CRM Pipeline
              </div>
              <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
                Consultation Funnel
              </h2>
            </div>
            <FolderCheck size={16} className="text-[#6E6559]" />
          </div>
          <div className="space-y-3">
            {(data?.leads_by_status || []).map((st) => (
              <div
                key={st.status}
                className="flex items-center justify-between py-2 border-b border-[#26231F] last:border-b-0 text-sm"
              >
                <span className="uppercase text-[11px] tracking-[0.18em] text-[#A89F91]">
                  {st.status}
                </span>
                <span className="font-semibold tabular-nums text-[#F5F2EB]">{st.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`${ADMIN_SURFACE} p-6 lg:col-span-8 min-w-0`}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                Latest Activity
              </div>
              <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] mt-1">
                Recent Consultations & Enquiries
              </h2>
            </div>
            <Link
              to="/admin/leads"
              className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A46A] hover:underline inline-flex items-center gap-1"
            >
              <span>Open Leads CRM</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>

          {!data?.recent_leads?.length ? (
            <p className="py-8 text-sm text-[#6E6559]">No consultations or enquiries yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#26231F] text-[10px] uppercase tracking-[0.18em] text-[#6E6559]">
                    <th className="py-2.5 pr-4">Client</th>
                    <th className="py-2.5 pr-4">Scope / Location</th>
                    <th className="py-2.5 pr-4">Source</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#26231F]">
                  {data.recent_leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#1B1916]/60">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-[#F5F2EB]">{lead.name}</div>
                        <div className="text-xs text-[#A89F91]">{lead.email}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#A89F91]">
                        {lead.project_type || "General"}
                        {lead.location ? ` · ${lead.location}` : ""}
                      </td>
                      <td className="py-3 pr-4 text-[10px] uppercase tracking-[0.18em] text-[#C8A46A]">
                        {lead.source || "contact"}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-block px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] border border-[#2E2A24] bg-[#1B1916] text-[#F5F2EB] rounded-[2px]">
                          {lead.status === "qualified" ? "scheduled" : lead.status}
                        </span>
                      </td>
                      <td className="py-3 text-right text-xs text-[#A89F91] whitespace-nowrap">
                        {new Date(lead.created_at).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
