import { useEffect, useState } from "react";
import { Trash2, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

const STATUS_OPTIONS = ["new", "contacted", "qualified", "closed"];

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchLeads = async () => {
    try {
      const { data } = await api.get("/leads");
      setLeads(data);
    } catch {
      toast.error("Could not load leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/leads/${id}`, { status });
      setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)));
      toast.success("Status updated");
    } catch {
      toast.error("Could not update status");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this lead?")) return;
    try {
      await api.delete(`/leads/${id}`);
      setLeads((ls) => ls.filter((l) => l.id !== id));
      toast.success("Lead removed");
    } catch {
      toast.error("Could not delete lead");
    }
  };

  const visible = filter === "all" ? leads : leads.filter((l) => l.status === filter);
  const counts = STATUS_OPTIONS.reduce(
    (acc, s) => ({ ...acc, [s]: leads.filter((l) => l.status === s).length }),
    {},
  );

  return (
    <div className="p-6 md:p-8 lg:p-12" data-testid="admin-leads-page">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-10">
        <div>
          <div className="ngi-overline mb-2">
            <span className="ngi-rule" />Inbox
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-light text-[#241E18]">Leads</h1>
        </div>
        <div className="text-sm text-[#5E4F3D]">{leads.length} total enquiries</div>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {["all", ...STATUS_OPTIONS].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            data-testid={`leads-filter-${s}`}
            className={`text-[10px] font-semibold tracking-[0.2em] uppercase px-4 py-2.5 rounded-[2px] transition-colors ${
              filter === s
                ? "bg-[#7A5415] text-white"
                : "border border-[#D7C7AE] bg-white text-[#241E18] hover:border-[#7A5415]"
            }`}
          >
            {s} {s !== "all" && <span className="ml-1 opacity-70">({counts[s] || 0})</span>}
          </button>
        ))}
      </div>

      <div className="border-y border-[#D7C7AE] divide-y divide-[#D7C7AE] bg-white rounded-[2px]">
        {loading ? (
          <p className="py-12 text-center text-[#5E4F3D]">Loading leads…</p>
        ) : visible.length === 0 ? (
          <p className="py-12 text-center text-[#5E4F3D]">No leads to show.</p>
        ) : (
          visible.map((lead) => (
            <div
              key={lead.id}
              className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              data-testid={`lead-row-${lead.id}`}
            >
              <div className="lg:col-span-3">
                <div className="font-serif text-2xl text-[#241E18]">{lead.name}</div>
                <div className="text-xs text-[#6E604F] mt-1">
                  {new Date(lead.created_at).toLocaleString("en-IN")}
                </div>
                <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#7A5415] mt-2">
                  via {lead.source}
                </div>
              </div>

              <div className="lg:col-span-3 text-sm space-y-1.5">
                <a href={`mailto:${lead.email}`} className="flex items-center gap-2 ngi-link-underline break-all text-[#241E18] hover:text-[#7A5415]">
                  <Mail size={13} className="shrink-0 text-[#7A5415]" />
                  <span>{lead.email}</span>
                </a>
                <a href={`tel:${lead.phone}`} className="flex items-center gap-2 ngi-link-underline text-[#241E18] hover:text-[#7A5415]">
                  <Phone size={13} className="shrink-0 text-[#7A5415]" />
                  <span>{lead.phone}</span>
                </a>
              </div>

              <div className="lg:col-span-3 text-sm space-y-1 text-[#241E18]">
                {lead.project_type && (
                  <div>
                    <span className="text-[#6E604F]">Project:</span> {lead.project_type}
                  </div>
                )}
                {lead.budget && (
                  <div>
                    <span className="text-[#6E604F]">Budget:</span> {lead.budget}
                  </div>
                )}
                {lead.timeline && (
                  <div>
                    <span className="text-[#6E604F]">Timeline:</span> {lead.timeline}
                  </div>
                )}
                {lead.location && (
                  <div>
                    <span className="text-[#6E604F]">Location:</span> {lead.location}
                  </div>
                )}
                {lead.message && <p className="mt-2 text-[#5E4F3D] italic">“{lead.message}”</p>}
              </div>

              <div className="lg:col-span-2">
                <label htmlFor={`lead-status-${lead.id}`} className="sr-only">
                  Status for {lead.name}
                </label>
                <select
                  id={`lead-status-${lead.id}`}
                  value={lead.status}
                  onChange={(e) => updateStatus(lead.id, e.target.value)}
                  data-testid={`lead-status-${lead.id}`}
                  className="bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] px-3 py-2.5 text-[10px] font-semibold tracking-[0.2em] uppercase w-full rounded-[2px] text-[#241E18]"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1 lg:text-right">
                <button
                  type="button"
                  onClick={() => remove(lead.id)}
                  aria-label={`Delete lead from ${lead.name}`}
                  data-testid={`lead-delete-${lead.id}`}
                  className="text-[#6E604F] hover:text-red-700 transition-colors p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
