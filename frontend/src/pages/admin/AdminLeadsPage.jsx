import { useEffect, useState } from "react";
import {
  ArrowDownUp,
  Calendar,
  Download,
  Mail,
  Phone,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import {
  ADMIN_BTN_DANGER,
  ADMIN_BTN_GOLD,
  ADMIN_BTN_OUTLINE,
  ADMIN_INPUT,
  ADMIN_LABEL,
  ADMIN_PLAYFAIR,
  ADMIN_SURFACE,
  AdminPageHeader,
  ConfirmModal,
} from "@/components/admin/AdminUI";

const STATUS_OPTIONS = ["new", "contacted", "scheduled", "completed", "closed"];

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [activeLead, setActiveLead] = useState(null);
  const [drawerForm, setDrawerForm] = useState({ status: "new", preferred_date: "", notes: "" });
  const [savingDrawer, setSavingDrawer] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const fetchLeads = async (opts = {}) => {
    setLoading(true);
    const params = {
      status: (opts.filter ?? filter) !== "all" ? opts.filter ?? filter : undefined,
      source: (opts.source ?? sourceFilter) !== "all" ? opts.source ?? sourceFilter : undefined,
      q: (opts.search ?? search).trim() || undefined,
      sort: opts.sort ?? sortOrder,
    };
    try {
      const { data } = await api.get("/leads", { params });
      setLeads(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Could not load consultations and enquiries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quickStatusUpdate = async (id, status) => {
    try {
      const { data } = await api.patch(`/leads/${id}`, { status });
      setLeads((prev) => prev.map((l) => (l.id === id ? data : l)));
      if (activeLead?.id === id) {
        setActiveLead(data);
        setDrawerForm((f) => ({ ...f, status: data.status }));
      }
      toast.success("Status updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Could not update status");
    }
  };

  const openLeadDrawer = (lead) => {
    setActiveLead(lead);
    setDrawerForm({
      status: lead.status === "qualified" ? "scheduled" : lead.status || "new",
      preferred_date: lead.preferred_date || "",
      notes: lead.notes || "",
    });
  };

  const saveLeadDrawer = async (e) => {
    e.preventDefault();
    if (!activeLead) return;
    setSavingDrawer(true);
    try {
      const { data } = await api.patch(`/leads/${activeLead.id}`, {
        status: drawerForm.status,
        preferred_date: drawerForm.preferred_date,
        notes: drawerForm.notes,
      });
      setLeads((prev) => prev.map((l) => (l.id === data.id ? data : l)));
      setActiveLead(data);
      toast.success("Consultation record updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Could not save enquiry");
    } finally {
      setSavingDrawer(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/leads/${deleteTarget.id}`);
      setLeads((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      if (activeLead?.id === deleteTarget.id) setActiveLead(null);
      setDeleteTarget(null);
      toast.success("Enquiry removed");
    } catch {
      toast.error("Could not delete enquiry");
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get("/admin/leads/export.csv", {
        params: {
          status: filter !== "all" ? filter : undefined,
          source: sourceFilter !== "all" ? sourceFilter : undefined,
          q: search.trim() || undefined,
          sort: sortOrder,
        },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nextgen-consultations-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Exported filtered enquiries CSV");
    } catch {
      toast.error("CSV export failed");
    } finally {
      setExporting(false);
    }
  };

  const counts = STATUS_OPTIONS.reduce(
    (acc, s) => ({
      ...acc,
      [s]: leads.filter((l) => (l.status === "qualified" ? "scheduled" : l.status) === s).length,
    }),
    {},
  );

  return (
    <div className="p-6 md:p-8 lg:p-10" data-testid="admin-leads-page">
      <AdminPageHeader
        eyebrow="Consultations & Enquiries"
        title="Client Pipeline"
        subtitle="Manage architectural consultation bookings, site visits, internal notes, and export client records."
        actions={
          <button
            type="button"
            disabled={exporting}
            onClick={exportCsv}
            data-testid="leads-export-csv"
            className={ADMIN_BTN_GOLD}
          >
            <Download size={14} />
            <span>{exporting ? "Exporting…" : "Export CSV"}</span>
          </button>
        }
      />

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {["all", ...STATUS_OPTIONS].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setFilter(s);
                fetchLeads({ filter: s });
              }}
              data-testid={`leads-filter-${s}`}
              className={`px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] rounded-[2px] border transition-colors ${
                filter === s
                  ? "bg-[#C8A46A] text-[#0C0B0A] border-[#C8A46A]"
                  : "bg-[#141311] text-[#A89F91] border-[#26231F] hover:border-[#C8A46A]/60"
              }`}
            >
              {s} {s !== "all" && filter === "all" && <span className="ml-1 opacity-75">({counts[s] || 0})</span>}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6559]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                fetchLeads({ search: e.target.value });
              }}
              placeholder="Search name, phone, notes…"
              data-testid="leads-search-input"
              className={`${ADMIN_INPUT} pl-9`}
            />
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              fetchLeads({ source: e.target.value });
            }}
            aria-label="Filter by source"
            className="bg-[#1B1916] border border-[#2E2A24] px-3 py-2.5 text-xs text-[#F5F2EB] rounded-[2px]"
          >
            <option value="all">All Sources</option>
            <option value="consultation">Consultation</option>
            <option value="contact">Contact Form</option>
          </select>

          <button
            type="button"
            onClick={() => {
              const nextSort = sortOrder === "desc" ? "asc" : "desc";
              setSortOrder(nextSort);
              fetchLeads({ sort: nextSort });
            }}
            className={ADMIN_BTN_OUTLINE}
          >
            <ArrowDownUp size={13} />
            <span>{sortOrder === "desc" ? "Newest" : "Oldest"}</span>
          </button>
        </div>
      </div>

      {/* Leads List */}
      <div className={`${ADMIN_SURFACE} divide-y divide-[#26231F]`}>
        {loading ? (
          <p className="py-16 text-center text-sm text-[#A89F91]">Loading client pipeline…</p>
        ) : leads.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#A89F91]">No enquiries match the active filters.</p>
        ) : (
          leads.map((lead) => {
            const normalizedStatus = lead.status === "qualified" ? "scheduled" : lead.status;
            return (
              <div
                key={lead.id}
                className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start hover:bg-[#1B1916]/50 transition-colors"
                data-testid={`lead-row-${lead.id}`}
              >
                <div className="lg:col-span-3">
                  <button
                    type="button"
                    onClick={() => openLeadDrawer(lead)}
                    className="text-left group focus-visible:outline-none"
                  >
                    <div
                      style={ADMIN_PLAYFAIR}
                      className="text-2xl text-[#F5F2EB] group-hover:text-[#C8A46A] transition-colors"
                    >
                      {lead.name}
                    </div>
                  </button>
                  <div className="text-xs text-[#6E6559] mt-1">
                    {new Date(lead.created_at).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#C8A46A] mt-2">
                    via {lead.source || "contact"}
                    {lead.preferred_date ? ` · Prefers ${lead.preferred_date}` : ""}
                  </div>
                </div>

                <div className="lg:col-span-3 text-sm space-y-1.5">
                  <a
                    href={`mailto:${lead.email}`}
                    className="flex items-center gap-2 break-all text-[#F5F2EB] hover:text-[#C8A46A]"
                  >
                    <Mail size={13} className="shrink-0 text-[#C8A46A]" />
                    <span>{lead.email}</span>
                  </a>
                  <a
                    href={`tel:${lead.phone}`}
                    className="flex items-center gap-2 text-[#F5F2EB] hover:text-[#C8A46A]"
                  >
                    <Phone size={13} className="shrink-0 text-[#C8A46A]" />
                    <span>{lead.phone}</span>
                  </a>
                </div>

                <div className="lg:col-span-3 text-xs space-y-1 text-[#A89F91]">
                  {lead.project_type && (
                    <div>
                      <span className="text-[#6E6559]">Scope:</span>{" "}
                      <span className="text-[#F5F2EB]">{lead.project_type}</span>
                    </div>
                  )}
                  {lead.budget && (
                    <div>
                      <span className="text-[#6E6559]">Budget:</span>{" "}
                      <span className="text-[#F5F2EB]">{lead.budget}</span>
                    </div>
                  )}
                  {lead.location && (
                    <div>
                      <span className="text-[#6E6559]">City:</span>{" "}
                      <span className="text-[#F5F2EB]">{lead.location}</span>
                    </div>
                  )}
                  {lead.message && <p className="mt-1.5 italic text-[#D7C7AE] line-clamp-2">&ldquo;{lead.message}&rdquo;</p>}
                </div>

                <div className="lg:col-span-2">
                  <label htmlFor={`lead-status-${lead.id}`} className="sr-only">
                    Status for {lead.name}
                  </label>
                  <select
                    id={`lead-status-${lead.id}`}
                    value={normalizedStatus}
                    onChange={(e) => quickStatusUpdate(lead.id, e.target.value)}
                    data-testid={`lead-status-${lead.id}`}
                    className="bg-[#1B1916] border border-[#2E2A24] focus:border-[#C8A46A] px-3 py-2.5 text-[10px] font-semibold tracking-[0.2em] uppercase w-full rounded-[2px] text-[#F5F2EB]"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-1 flex items-center lg:justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openLeadDrawer(lead)}
                    data-testid={`lead-open-${lead.id}`}
                    className="px-2.5 py-1.5 text-[10px] uppercase tracking-[0.16em] border border-[#2E2A24] hover:border-[#C8A46A] text-[#C8A46A] rounded-[2px]"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(lead)}
                    aria-label={`Delete lead from ${lead.name}`}
                    data-testid={`lead-delete-${lead.id}`}
                    className="text-[#6E6559] hover:text-[#FCA5A5] transition-colors p-1.5"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Individual Enquiry Detail Drawer */}
      {activeLead && (
        <div
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          data-testid="lead-detail-drawer"
          data-lenis-prevent
        >
          <div className="w-full max-w-lg h-full bg-[#141311] border-l border-[#26231F] flex flex-col">
            <div className="px-6 py-4 border-b border-[#26231F] flex items-center justify-between bg-[#100F0D]">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                  Enquiry Record &middot; via {activeLead.source || "contact"}
                </div>
                <h2 style={ADMIN_PLAYFAIR} className="text-2xl text-[#F5F2EB]">
                  {activeLead.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                aria-label="Close enquiry drawer"
                className="text-[#A89F91] hover:text-[#F5F2EB] p-1"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveLeadDrawer} className="flex-1 overflow-y-auto p-6 space-y-5" data-lenis-prevent>
              <div className="bg-[#1B1916] border border-[#26231F] p-4 rounded-[2px] space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6E6559]">Email</span>
                  <a href={`mailto:${activeLead.email}`} className="text-[#C8A46A] hover:underline">
                    {activeLead.email}
                  </a>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6559]">Phone</span>
                  <a href={`tel:${activeLead.phone}`} className="text-[#F5F2EB] hover:text-[#C8A46A]">
                    {activeLead.phone}
                  </a>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6559]">Submitted</span>
                  <span className="text-[#A89F91]">{new Date(activeLead.created_at).toLocaleString("en-IN")}</span>
                </div>
                {activeLead.project_type && (
                  <div className="flex justify-between">
                    <span className="text-[#6E6559]">Project Type</span>
                    <span className="text-[#F5F2EB]">{activeLead.project_type}</span>
                  </div>
                )}
                {activeLead.budget && (
                  <div className="flex justify-between">
                    <span className="text-[#6E6559]">Budget</span>
                    <span className="text-[#F5F2EB]">{activeLead.budget}</span>
                  </div>
                )}
                {activeLead.timeline && (
                  <div className="flex justify-between">
                    <span className="text-[#6E6559]">Timeline</span>
                    <span className="text-[#F5F2EB]">{activeLead.timeline}</span>
                  </div>
                )}
                {activeLead.location && (
                  <div className="flex justify-between">
                    <span className="text-[#6E6559]">Location</span>
                    <span className="text-[#F5F2EB]">{activeLead.location}</span>
                  </div>
                )}
              </div>

              {activeLead.message && (
                <div>
                  <div className={ADMIN_LABEL}>Project Requirements</div>
                  <p className="text-sm text-[#D7C7AE] bg-[#1B1916] border border-[#26231F] p-3.5 rounded-[2px] leading-relaxed">
                    {activeLead.message}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="drawer-status" className={ADMIN_LABEL}>Status</label>
                  <select
                    id="drawer-status"
                    value={drawerForm.status}
                    onChange={(e) => setDrawerForm({ ...drawerForm, status: e.target.value })}
                    data-testid="drawer-lead-status"
                    className={ADMIN_INPUT}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="drawer-date" className={ADMIN_LABEL}>
                    <Calendar size={11} className="inline mr-1" /> Consultation Date
                  </label>
                  <input
                    id="drawer-date"
                    type="date"
                    value={drawerForm.preferred_date}
                    onChange={(e) => setDrawerForm({ ...drawerForm, preferred_date: e.target.value })}
                    data-testid="drawer-lead-date"
                    className={ADMIN_INPUT}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="drawer-notes" className={ADMIN_LABEL}>Internal Studio Notes</label>
                <textarea
                  id="drawer-notes"
                  rows={5}
                  value={drawerForm.notes}
                  onChange={(e) => setDrawerForm({ ...drawerForm, notes: e.target.value })}
                  placeholder="Record call summary, site visit schedule, architect assigned…"
                  data-testid="drawer-lead-notes"
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="pt-4 border-t border-[#26231F] flex justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(activeLead)}
                  className={ADMIN_BTN_DANGER}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
                <button
                  type="submit"
                  disabled={savingDrawer}
                  data-testid="drawer-lead-save"
                  className={ADMIN_BTN_GOLD}
                >
                  {savingDrawer ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete enquiry from "${deleteTarget?.name}"?`}
        message="This consultation record will be permanently deleted from the pipeline."
        confirmLabel="Delete Enquiry"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
