import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  FolderPlus,
  GripVertical,
  ImagePlus,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError, resolveMediaUrl } from "@/lib/api";
import { bulkUploadMediaFiles, replaceMediaFile, uploadMediaFile } from "@/lib/mediaClient";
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
  MediaPickerModal,
} from "@/components/admin/AdminUI";

const EMPTY_PROJECT = {
  title: "",
  slug: "",
  category: "residence",
  status: "draft",
  featured: false,
  location: "",
  year: new Date().getFullYear(),
  area: "",
  duration: "",
  cover_image: "",
  cover_media_id: null,
  cover_width: null,
  cover_height: null,
  cover_alt: "",
  gallery: [],
  gallery_meta: [],
  overview: "",
  challenge: "",
  concept: "",
  materials: [],
  timeline_phases: [
    { phase: "Discovery & Concept", duration: "4 weeks" },
    { phase: "Design Development", duration: "8 weeks" },
    { phase: "Execution & Handover", duration: "12 weeks" },
  ],
  testimonial_quote: "",
  testimonial_author: "",
};

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function normalizeFormFromProject(proj) {
  const galleryMeta =
    Array.isArray(proj.gallery_meta) && proj.gallery_meta.length > 0
      ? [...proj.gallery_meta].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : (proj.gallery || []).map((src, idx) => ({
          media_id: null,
          src,
          alt: "",
          caption: "",
          width: null,
          height: null,
          order: idx,
        }));

  return {
    ...EMPTY_PROJECT,
    ...proj,
    status: proj.status || "published",
    gallery_meta: galleryMeta,
    materials: Array.isArray(proj.materials) ? proj.materials : [],
    timeline_phases: Array.isArray(proj.timeline_phases) ? proj.timeline_phases : [],
    testimonial_quote: proj.testimonial_quote || "",
    testimonial_author: proj.testimonial_author || "",
  };
}

function ProjectPreviewModal({ form, onClose }) {
  const [viewport, setViewport] = useState("desktop");
  const allPhotos = [
    form.cover_image
      ? { src: form.cover_image, alt: form.cover_alt || form.title }
      : null,
    ...(form.gallery_meta || []),
  ].filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-[115] bg-black/85 backdrop-blur-xs flex flex-col p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      data-lenis-prevent
    >
      <div className="bg-[#141311] border border-[#2E2A24] px-5 py-3 flex items-center justify-between gap-4 rounded-t-[2px]">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
            Editorial Preview ({form.status})
          </span>
          <span className="text-sm text-[#F5F2EB]">{form.title || "Untitled Project"}</span>
        </div>
        <div className="flex items-center gap-2">
          {["desktop", "mobile"].map((vp) => (
            <button
              key={vp}
              type="button"
              onClick={() => setViewport(vp)}
              className={`px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] border rounded-[2px] ${
                viewport === vp
                  ? "bg-[#C8A46A] text-[#0C0B0A] border-[#C8A46A]"
                  : "border-[#2E2A24] text-[#A89F91]"
              }`}
            >
              {vp}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="ml-2 text-[#A89F91] hover:text-[#F5F2EB] p-1"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#0C0B0A] border-x border-b border-[#2E2A24] p-4 flex justify-center" data-lenis-prevent>
        <div
          className={`bg-[#FCFBF8] text-[#10100F] transition-all overflow-y-auto ${
            viewport === "mobile" ? "w-full max-w-[375px] border border-[#2E2A24]" : "w-full max-w-[1160px]"
          }`}
        >
          <div className="px-6 sm:px-12 py-14 text-center">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#735929]">
              {form.category || "Residence"} {form.location ? `· ${form.location}` : ""}
            </div>
            <h2
              style={ADMIN_PLAYFAIR}
              className="mt-4 text-3xl sm:text-5xl font-normal tracking-[-0.02em] text-[#10100F]"
            >
              {form.title || "Untitled Residence"}
            </h2>
            {form.overview && (
              <p className="mt-4 max-w-[600px] mx-auto text-[14.5px] leading-[1.7] text-[#5E4F3D]">
                {form.overview}
              </p>
            )}
          </div>

          <div className="px-6 sm:px-12 pb-16 space-y-12">
            {allPhotos.map((ph, i) => (
              <div key={`${ph.src}-${i}`} className="mx-auto max-w-[960px] overflow-hidden bg-[#EFE6D6]">
                <img
                  src={resolveMediaUrl(ph.src)}
                  alt={ph.alt || form.title}
                  className="w-full h-auto object-cover"
                />
              </div>
            ))}

            {(form.challenge || form.concept) && (
              <div className="mx-auto max-w-[720px] grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                {form.challenge && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#735929] mb-2">
                      The Brief
                    </div>
                    <p className="text-sm leading-relaxed text-[#4C3F30]">{form.challenge}</p>
                  </div>
                )}
                {form.concept && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#735929] mb-2">
                      The Approach
                    </div>
                    <p className="text-sm leading-relaxed text-[#4C3F30]">{form.concept}</p>
                  </div>
                )}
              </div>
            )}

            {form.testimonial_quote && (
              <blockquote className="mx-auto max-w-[620px] text-center pt-4">
                <p style={ADMIN_PLAYFAIR} className="text-xl italic text-[#241E18]">
                  &ldquo;{form.testimonial_quote}&rdquo;
                </p>
                {form.testimonial_author && (
                  <footer className="mt-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6E604F]">
                    {form.testimonial_author}
                  </footer>
                )}
              </blockquote>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [activeTab, setActiveTab] = useState("identity");
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [materialInput, setMaterialInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [pickerState, setPickerState] = useState({ open: false, mode: "gallery" });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [dragRowId, setDragRowId] = useState(null);
  const [dragPhotoIdx, setDragPhotoIdx] = useState(null);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/projects");
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed loading projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const openCreate = () => {
    setEditingId("new");
    setActiveTab("identity");
    setSlugTouched(false);
    setForm(EMPTY_PROJECT);
  };

  const openEdit = (proj) => {
    setEditingId(proj.id || proj.slug);
    setActiveTab("identity");
    setSlugTouched(true);
    setForm(normalizeFormFromProject(proj));
  };

  const closeEditor = () => {
    setEditingId(null);
    setForm(EMPTY_PROJECT);
    setPreviewOpen(false);
  };

  const saveProject = async (targetStatus = form.status) => {
    if (!form.title.trim() || !form.slug.trim() || !form.location.trim() || !form.cover_image.trim()) {
      toast.error("Title, slug, location, and cover photograph are required.");
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      status: targetStatus,
      year: Number(form.year) || 2025,
      gallery_meta: (form.gallery_meta || []).map((item, idx) => ({
        ...item,
        order: idx,
      })),
      gallery: (form.gallery_meta || []).map((item) => item.src),
      testimonial_quote: form.testimonial_quote?.trim() || null,
      testimonial_author: form.testimonial_author?.trim() || null,
    };

    try {
      if (editingId === "new") {
        const { data } = await api.post("/admin/projects", payload);
        setProjects((prev) => [data, ...prev]);
        toast.success(
          targetStatus === "published" ? "Project created and published live." : "Draft project saved.",
        );
      } else {
        const { data } = await api.put(`/admin/projects/${editingId}`, payload);
        setProjects((prev) => prev.map((p) => (p.id === data.id ? data : p)));
        toast.success(
          targetStatus === "published" ? "Project updated and live." : "Draft changes saved.",
        );
      }
      closeEditor();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Could not save project");
    } finally {
      setSaving(false);
    }
  };

  const quickPatch = async (proj, patch) => {
    try {
      const { data } = await api.patch(`/admin/projects/${proj.id}`, patch);
      setProjects((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      toast.success("Project updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Update failed");
    }
  };

  const commitOrder = async (nextList) => {
    setProjects(nextList);
    try {
      await api.post("/admin/projects/reorder", {
        ordered_ids: nextList.map((p) => p.id),
      });
      toast.success("Portfolio order saved");
    } catch {
      toast.error("Could not persist order");
    }
  };

  const moveProjectRow = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    commitOrder(copy);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/projects/${deleteTarget.id}`);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success("Project removed. Shared media assets preserved.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    setUploadingPhotos(true);
    try {
      const asset = await uploadMediaFile(file, {
        project_id: editingId && editingId !== "new" ? editingId : undefined,
        alt: form.title ? `${form.title} — architectural lead photograph` : "",
      });
      setForm((prev) => ({
        ...prev,
        cover_image: asset.url,
        cover_media_id: asset.id,
        cover_width: asset.width,
        cover_height: asset.height,
        cover_alt: prev.cover_alt || asset.alt || prev.title,
      }));
      toast.success("Cover photograph uploaded");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Upload failed");
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleGalleryUpload = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type?.startsWith("image/"));
    if (!files.length) return;
    setUploadingPhotos(true);
    const { uploaded, errors } = await bulkUploadMediaFiles(files, {
      project_id: editingId && editingId !== "new" ? editingId : undefined,
    });
    setUploadingPhotos(false);
    if (uploaded.length) {
      setForm((prev) => {
        const startOrder = (prev.gallery_meta || []).length;
        const added = uploaded.map((asset, i) => ({
          media_id: asset.id,
          src: asset.url,
          alt: asset.alt || `${prev.title || "Project"} — photograph`,
          caption: asset.caption || "",
          width: asset.width,
          height: asset.height,
          order: startOrder + i,
        }));
        const nextMeta = [...(prev.gallery_meta || []), ...added];
        return {
          ...prev,
          gallery_meta: nextMeta,
          gallery: nextMeta.map((m) => m.src),
        };
      });
      toast.success(`Added ${uploaded.length} photograph${uploaded.length > 1 ? "s" : ""} to sequence`);
    }
    if (errors.length) toast.error(`${errors.length} upload failed`);
  };

  const handleReplaceGalleryPhoto = async (idx, file) => {
    if (!file) return;
    const item = form.gallery_meta[idx];
    setUploadingPhotos(true);
    try {
      const asset = item?.media_id
        ? await replaceMediaFile(item.media_id, file)
        : await uploadMediaFile(file, {
            project_id: editingId && editingId !== "new" ? editingId : undefined,
          });
      setForm((prev) => {
        const next = [...prev.gallery_meta];
        next[idx] = {
          ...next[idx],
          media_id: asset.id,
          src: asset.url,
          width: asset.width,
          height: asset.height,
        };
        return { ...prev, gallery_meta: next, gallery: next.map((m) => m.src) };
      });
      toast.success("Photograph replaced");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Replacement failed");
    } finally {
      setUploadingPhotos(false);
    }
  };

  const moveGalleryPhoto = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= form.gallery_meta.length) return;
    setForm((prev) => {
      const next = [...prev.gallery_meta];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      const reindexed = next.map((m, i) => ({ ...m, order: i }));
      return { ...prev, gallery_meta: reindexed, gallery: reindexed.map((m) => m.src) };
    });
  };

  const makeCoverFromGallery = (idx) => {
    setForm((prev) => {
      const chosen = prev.gallery_meta[idx];
      if (!chosen) return prev;
      const remaining = prev.gallery_meta.filter((_, i) => i !== idx);
      if (prev.cover_image) {
        remaining.unshift({
          media_id: prev.cover_media_id || null,
          src: prev.cover_image,
          alt: prev.cover_alt || "",
          caption: "",
          width: prev.cover_width || null,
          height: prev.cover_height || null,
          order: 0,
        });
      }
      const reindexed = remaining.map((m, i) => ({ ...m, order: i }));
      return {
        ...prev,
        cover_image: chosen.src,
        cover_media_id: chosen.media_id || null,
        cover_width: chosen.width || null,
        cover_height: chosen.height || null,
        cover_alt: chosen.alt || prev.cover_alt,
        gallery_meta: reindexed,
        gallery: reindexed.map((m) => m.src),
      };
    });
    toast.success("Promoted to cover photograph");
  };

  const visible = projects.filter((p) => {
    if (statusFilter === "published" && p.status === "draft") return false;
    if (statusFilter === "draft" && p.status !== "draft") return false;
    if (statusFilter === "featured" && !p.featured) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return `${p.title} ${p.slug} ${p.location} ${p.category}`.toLowerCase().includes(q);
    }
    return true;
  });

  const canReorderAll = statusFilter === "all" && !search.trim();

  return (
    <div className="p-6 md:p-8 lg:p-10" data-testid="admin-projects-page">
      <AdminPageHeader
        eyebrow="Portfolio CMS"
        title="Projects & Commissions"
        subtitle="Create new residences, curate gallery sequences, preview editorial layouts, and publish live updates without redeploying."
        actions={
          <button
            type="button"
            onClick={openCreate}
            data-testid="admin-project-new"
            className={ADMIN_BTN_GOLD}
          >
            <FolderPlus size={14} />
            <span>New Project</span>
          </button>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {[
            { k: "all", label: `All (${projects.length})` },
            { k: "published", label: `Published (${projects.filter((p) => p.status !== "draft").length})` },
            { k: "draft", label: `Drafts (${projects.filter((p) => p.status === "draft").length})` },
            { k: "featured", label: `Featured (${projects.filter((p) => p.featured).length})` },
          ].map((tab) => (
            <button
              key={tab.k}
              type="button"
              onClick={() => setStatusFilter(tab.k)}
              className={`px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] rounded-[2px] border transition-colors ${
                statusFilter === tab.k
                  ? "bg-[#C8A46A] text-[#0C0B0A] border-[#C8A46A]"
                  : "bg-[#141311] text-[#A89F91] border-[#26231F] hover:border-[#C8A46A]/60"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6559]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by title, slug, location…"
            className={`${ADMIN_INPUT} pl-9`}
          />
        </div>
      </div>

      {/* Project List */}
      <div className={`${ADMIN_SURFACE} divide-y divide-[#26231F]`}>
        {loading ? (
          <div className="py-16 text-center text-sm text-[#A89F91]">Loading portfolio catalog…</div>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#A89F91]">No projects match your current filter.</div>
        ) : (
          visible.map((proj, idx) => {
            const photoCount = 1 + (proj.gallery_meta?.length || proj.gallery?.length || 0);
            return (
              <div
                key={proj.id || proj.slug}
                draggable={canReorderAll}
                onDragStart={() => setDragRowId(proj.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!dragRowId || dragRowId === proj.id || !canReorderAll) return;
                  const fromIdx = projects.findIndex((p) => p.id === dragRowId);
                  const toIdx = projects.findIndex((p) => p.id === proj.id);
                  if (fromIdx < 0 || toIdx < 0) return;
                  const copy = [...projects];
                  const [moved] = copy.splice(fromIdx, 1);
                  copy.splice(toIdx, 0, moved);
                  setDragRowId(null);
                  commitOrder(copy);
                }}
                data-testid={`admin-project-row-${proj.slug}`}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#1B1916]/50 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {canReorderAll && (
                    <div className="flex items-center gap-1 text-[#6E6559] shrink-0">
                      <GripVertical size={15} className="cursor-grab" />
                      <div className="flex flex-col">
                        <button
                          type="button"
                          onClick={() => moveProjectRow(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${proj.title} up`}
                          className="hover:text-[#C8A46A] disabled:opacity-25 p-0.5"
                        >
                          <ArrowUp size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveProjectRow(idx, 1)}
                          disabled={idx === projects.length - 1}
                          aria-label={`Move ${proj.title} down`}
                          className="hover:text-[#C8A46A] disabled:opacity-25 p-0.5"
                        >
                          <ArrowDown size={11} />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="w-24 aspect-[16/10] bg-[#0C0B0A] border border-[#2E2A24] rounded-[2px] overflow-hidden shrink-0">
                    {proj.cover_image && (
                      <img
                        src={resolveMediaUrl(proj.cover_image)}
                        alt={proj.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] truncate">
                        {proj.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] rounded-[2px] border ${
                          proj.status === "draft"
                            ? "border-[#8C713B]/50 bg-[#2A2215] text-[#E4C991]"
                            : "border-[#2D5A3F] bg-[#13261B] text-[#86EFAC]"
                        }`}
                      >
                        {proj.status || "published"}
                      </span>
                      {proj.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] border border-[#C8A46A]/50 text-[#C8A46A] rounded-[2px]">
                          <Star size={10} /> Featured
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[#A89F91] flex flex-wrap gap-x-3 gap-y-1">
                      <span>/{proj.slug}</span>
                      <span>&middot;</span>
                      <span>{proj.location}</span>
                      <span>&middot;</span>
                      <span>{photoCount} photographs</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => quickPatch(proj, { featured: !proj.featured })}
                    className={ADMIN_BTN_OUTLINE}
                  >
                    <Star size={12} className={proj.featured ? "text-[#C8A46A] fill-[#C8A46A]" : ""} />
                    <span>{proj.featured ? "Unfeature" : "Feature"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      quickPatch(proj, {
                        status: proj.status === "draft" ? "published" : "draft",
                      })
                    }
                    className={ADMIN_BTN_OUTLINE}
                  >
                    <span>{proj.status === "draft" ? "Publish" : "Move to Draft"}</span>
                  </button>
                  <a
                    href={`/portfolio/${proj.slug}?preview=1`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ADMIN_BTN_OUTLINE}
                  >
                    <Eye size={13} />
                    <span>Live</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openEdit(proj)}
                    data-testid={`admin-project-edit-${proj.slug}`}
                    className={ADMIN_BTN_GOLD}
                  >
                    <Edit3 size={13} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    aria-label={`Delete ${proj.title}`}
                    data-testid={`admin-project-delete-${proj.slug}`}
                    className={ADMIN_BTN_DANGER}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Editor Modal / Studio Drawer */}
      {editingId && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          data-testid="admin-project-editor"
          data-lenis-prevent
        >
          <div className="w-full max-w-5xl h-full bg-[#141311] border-l border-[#26231F] flex flex-col">
            <div className="px-6 py-4 border-b border-[#26231F] flex items-center justify-between gap-4 bg-[#100F0D]">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                  {editingId === "new" ? "New Commission" : "Editing Commission"}
                </div>
                <h2 style={ADMIN_PLAYFAIR} className="text-2xl text-[#F5F2EB]">
                  {form.title || "Untitled Residence"}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  data-testid="project-editor-preview"
                  className={ADMIN_BTN_OUTLINE}
                >
                  <Eye size={13} />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={closeEditor}
                  aria-label="Close project editor"
                  className="text-[#A89F91] hover:text-[#F5F2EB] p-2"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Editor Tabs */}
            <div className="px-6 border-b border-[#26231F] flex gap-6 bg-[#100F0D] overflow-x-auto whitespace-nowrap">
              {[
                { k: "identity", label: "01 Identity & Specs" },
                { k: "narrative", label: "02 Narrative & Materials" },
                { k: "gallery", label: `03 Photography (${(form.gallery_meta || []).length + (form.cover_image ? 1 : 0)})` },
              ].map((tab) => (
                <button
                  key={tab.k}
                  type="button"
                  onClick={() => setActiveTab(tab.k)}
                  data-testid={`project-tab-${tab.k}`}
                  className={`py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] border-b-2 transition-colors ${
                    activeTab === tab.k
                      ? "border-[#C8A46A] text-[#C8A46A]"
                      : "border-transparent text-[#A89F91] hover:text-[#F5F2EB]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6" data-lenis-prevent>
              {activeTab === "identity" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="proj-title" className={ADMIN_LABEL}>Project Name *</label>
                    <input
                      id="proj-title"
                      required
                      value={form.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setForm((f) => ({
                          ...f,
                          title,
                          slug: !slugTouched && editingId === "new" ? slugify(title) : f.slug,
                        }));
                      }}
                      placeholder="e.g. Indiranagar Courtyard House"
                      data-testid="project-form-title"
                      className={ADMIN_INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-slug" className={ADMIN_LABEL}>URL Slug *</label>
                    <input
                      id="proj-slug"
                      required
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setForm({ ...form, slug: slugify(e.target.value) });
                      }}
                      placeholder="indiranagar-courtyard-house"
                      data-testid="project-form-slug"
                      className={ADMIN_INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-cat" className={ADMIN_LABEL}>Category</label>
                    <select
                      id="proj-cat"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className={ADMIN_INPUT}
                    >
                      <option value="residence">Residence</option>
                      <option value="villa">Villa</option>
                      <option value="apartment">Apartment</option>
                      <option value="commercial">Commercial</option>
                      <option value="hospitality">Hospitality</option>
                      <option value="office">Office</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="proj-loc" className={ADMIN_LABEL}>Location *</label>
                    <input
                      id="proj-loc"
                      required
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="e.g. Indiranagar, Bengaluru"
                      data-testid="project-form-location"
                      className={ADMIN_INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-year" className={ADMIN_LABEL}>Completion Year</label>
                    <input
                      id="proj-year"
                      type="number"
                      min={1990}
                      max={2100}
                      value={form.year}
                      onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                      className={ADMIN_INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-area" className={ADMIN_LABEL}>Area</label>
                    <input
                      id="proj-area"
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      placeholder="e.g. 4,200 sq ft"
                      className={ADMIN_INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-duration" className={ADMIN_LABEL}>Duration</label>
                    <input
                      id="proj-duration"
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      placeholder="e.g. 10 months"
                      className={ADMIN_INPUT}
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-3 cursor-pointer text-sm text-[#F5F2EB]">
                      <input
                        type="checkbox"
                        checked={!!form.featured}
                        onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                        className="w-4 h-4 accent-[#C8A46A]"
                      />
                      <span>Feature on homepage showcase</span>
                    </label>
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="proj-overview" className={ADMIN_LABEL}>Editorial Overview</label>
                    <textarea
                      id="proj-overview"
                      rows={3}
                      value={form.overview}
                      onChange={(e) => setForm({ ...form, overview: e.target.value })}
                      placeholder="Concise two-sentence introduction shown beneath the project title…"
                      data-testid="project-form-overview"
                      className={ADMIN_INPUT}
                    />
                  </div>
                </div>
              )}

              {activeTab === "narrative" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="proj-challenge" className={ADMIN_LABEL}>The Brief (Challenge)</label>
                      <textarea
                        id="proj-challenge"
                        rows={4}
                        value={form.challenge}
                        onChange={(e) => setForm({ ...form, challenge: e.target.value })}
                        className={ADMIN_INPUT}
                      />
                    </div>
                    <div>
                      <label htmlFor="proj-concept" className={ADMIN_LABEL}>The Approach (Concept)</label>
                      <textarea
                        id="proj-concept"
                        rows={4}
                        value={form.concept}
                        onChange={(e) => setForm({ ...form, concept: e.target.value })}
                        className={ADMIN_INPUT}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={ADMIN_LABEL}>Materials</label>
                    <div className="flex gap-2 mb-3">
                      <input
                        value={materialInput}
                        onChange={(e) => setMaterialInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && materialInput.trim()) {
                            e.preventDefault();
                            setForm((f) => ({
                              ...f,
                              materials: [...f.materials, materialInput.trim()],
                            }));
                            setMaterialInput("");
                          }
                        }}
                        placeholder="Add material (e.g. Honed Travertine)"
                        className={ADMIN_INPUT}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!materialInput.trim()) return;
                          setForm((f) => ({
                            ...f,
                            materials: [...f.materials, materialInput.trim()],
                          }));
                          setMaterialInput("");
                        }}
                        className={ADMIN_BTN_OUTLINE}
                      >
                        <Plus size={14} /> Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {form.materials.map((m, idx) => (
                        <span
                          key={`${m}-${idx}`}
                          className="inline-flex items-center gap-2 px-3 py-1 bg-[#1B1916] border border-[#2E2A24] text-xs text-[#F5F2EB] rounded-[2px]"
                        >
                          {m}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                materials: f.materials.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label={`Remove ${m}`}
                            className="text-[#A89F91] hover:text-[#FCA5A5]"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="proj-quote" className={ADMIN_LABEL}>Homeowner Reflection Quote</label>
                      <textarea
                        id="proj-quote"
                        rows={2}
                        value={form.testimonial_quote}
                        onChange={(e) => setForm({ ...form, testimonial_quote: e.target.value })}
                        className={ADMIN_INPUT}
                      />
                    </div>
                    <div>
                      <label htmlFor="proj-author" className={ADMIN_LABEL}>Reflection Attribution</label>
                      <input
                        id="proj-author"
                        value={form.testimonial_author}
                        onChange={(e) => setForm({ ...form, testimonial_author: e.target.value })}
                        placeholder="e.g. Homeowners · Indiranagar"
                        className={ADMIN_INPUT}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "gallery" && (
                <div className="space-y-6">
                  {/* Cover Photograph Card */}
                  <div className="bg-[#1B1916] border border-[#2E2A24] p-5 rounded-[2px]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                          Lead Cover Photograph *
                        </div>
                        <p className="text-xs text-[#A89F91] mt-0.5">
                          Displayed at the top of the editorial project page and across the Work index.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <label className={`${ADMIN_BTN_GOLD} cursor-pointer`}>
                          <Upload size={13} />
                          <span>{uploadingPhotos ? "Uploading…" : "Upload Cover"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            disabled={uploadingPhotos}
                            data-testid="project-cover-upload-input"
                            onChange={(e) => {
                              handleCoverUpload(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setPickerState({ open: true, mode: "cover" })}
                          className={ADMIN_BTN_OUTLINE}
                        >
                          <Layers size={13} />
                          <span>Media Library</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-4 aspect-[16/10] bg-[#0C0B0A] border border-[#2E2A24] rounded-[2px] overflow-hidden flex items-center justify-center">
                        {form.cover_image ? (
                          <img
                            src={resolveMediaUrl(form.cover_image)}
                            alt={form.cover_alt || form.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-[#6E6559]">No cover selected</span>
                        )}
                      </div>
                      <div className="md:col-span-8 space-y-3">
                        <div>
                          <label htmlFor="proj-cover-url" className={ADMIN_LABEL}>Cover URL</label>
                          <input
                            id="proj-cover-url"
                            value={form.cover_image}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                cover_image: e.target.value,
                                cover_media_id: null,
                                cover_width: null,
                                cover_height: null,
                              })
                            }
                            placeholder="/api/media/... or /assets/..."
                            data-testid="project-cover-url"
                            className={ADMIN_INPUT}
                          />
                        </div>
                        <div>
                          <label htmlFor="proj-cover-alt" className={ADMIN_LABEL}>Cover Alt Description</label>
                          <input
                            id="proj-cover-alt"
                            value={form.cover_alt}
                            onChange={(e) => setForm({ ...form, cover_alt: e.target.value })}
                            className={ADMIN_INPUT}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sequence Photographs */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                          Exhibition Sequence ({form.gallery_meta.length} Plates)
                        </div>
                        <p className="text-xs text-[#A89F91] mt-0.5">
                          Drag rows or use arrows to reorder. Adjacent pairs at the end automatically compose as diptychs.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <label className={`${ADMIN_BTN_GOLD} cursor-pointer`}>
                          <ImagePlus size={13} />
                          <span>{uploadingPhotos ? "Uploading…" : "Upload Gallery Photos"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            multiple
                            disabled={uploadingPhotos}
                            data-testid="project-gallery-upload-input"
                            onChange={(e) => {
                              handleGalleryUpload(e.target.files);
                              e.target.value = "";
                            }}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setPickerState({ open: true, mode: "gallery" })}
                          className={ADMIN_BTN_OUTLINE}
                        >
                          <Layers size={13} />
                          <span>Add from Library</span>
                        </button>
                      </div>
                    </div>

                    {form.gallery_meta.length === 0 ? (
                      <div className="border border-dashed border-[#2E2A24] p-10 text-center text-sm text-[#6E6559] rounded-[2px]">
                        No sequence photographs added yet.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {form.gallery_meta.map((item, idx) => (
                          <div
                            key={`${item.src}-${idx}`}
                            draggable
                            onDragStart={() => setDragPhotoIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragPhotoIdx === null || dragPhotoIdx === idx) return;
                              setForm((prev) => {
                                const next = [...prev.gallery_meta];
                                const [moved] = next.splice(dragPhotoIdx, 1);
                                next.splice(idx, 0, moved);
                                const reindexed = next.map((m, i) => ({ ...m, order: i }));
                                return { ...prev, gallery_meta: reindexed, gallery: reindexed.map((m) => m.src) };
                              });
                              setDragPhotoIdx(null);
                            }}
                            data-testid={`project-gallery-item-${idx}`}
                            className="bg-[#1B1916] border border-[#2E2A24] p-3.5 rounded-[2px] flex flex-col sm:flex-row gap-4 items-start sm:items-center"
                          >
                            <div className="flex items-center gap-2 shrink-0 text-[#6E6559]">
                              <GripVertical size={15} className="cursor-grab" />
                              <span className="text-[11px] font-mono text-[#C8A46A] w-6">
                                {String(idx + 2).padStart(2, "0")}
                              </span>
                              <div className="w-24 aspect-[16/10] bg-[#0C0B0A] border border-[#2E2A24] rounded-[2px] overflow-hidden">
                                <img
                                  src={resolveMediaUrl(item.src)}
                                  alt={item.alt || "Gallery plate"}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            </div>

                            <div className="flex-1 w-full space-y-2">
                              <input
                                value={item.alt || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm((prev) => {
                                    const next = [...prev.gallery_meta];
                                    next[idx] = { ...next[idx], alt: val };
                                    return { ...prev, gallery_meta: next };
                                  });
                                }}
                                placeholder="Architectural alt text / room description"
                                className={ADMIN_INPUT}
                              />
                              <div className="text-[10.5px] text-[#6E6559] truncate font-mono">
                                {item.src} {item.width ? `· ${item.width}×${item.height}` : ""}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveGalleryPhoto(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Move photograph up"
                                data-testid={`gallery-move-up-${idx}`}
                                className="p-2 border border-[#2E2A24] hover:border-[#C8A46A] rounded-[2px] disabled:opacity-30"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveGalleryPhoto(idx, 1)}
                                disabled={idx === form.gallery_meta.length - 1}
                                aria-label="Move photograph down"
                                data-testid={`gallery-move-down-${idx}`}
                                className="p-2 border border-[#2E2A24] hover:border-[#C8A46A] rounded-[2px] disabled:opacity-30"
                              >
                                <ArrowDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => makeCoverFromGallery(idx)}
                                className="px-2.5 py-2 text-[10px] uppercase tracking-[0.16em] border border-[#2E2A24] hover:border-[#C8A46A] rounded-[2px] text-[#A89F91] hover:text-[#F5F2EB]"
                              >
                                Make Cover
                              </button>
                              <label className="p-2 border border-[#2E2A24] hover:border-[#C8A46A] rounded-[2px] cursor-pointer text-[#A89F91] hover:text-[#F5F2EB]" title="Replace photograph">
                                <RefreshCw size={13} />
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp,image/avif"
                                  onChange={(e) => {
                                    handleReplaceGalleryPhoto(idx, e.target.files?.[0]);
                                    e.target.value = "";
                                  }}
                                  className="sr-only"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((prev) => {
                                    const next = prev.gallery_meta.filter((_, i) => i !== idx).map((m, i) => ({ ...m, order: i }));
                                    return { ...prev, gallery_meta: next, gallery: next.map((m) => m.src) };
                                  })
                                }
                                aria-label="Remove photograph"
                                className="p-2 border border-[#7F1D1D]/60 hover:bg-[#7F1D1D]/40 text-[#FCA5A5] rounded-[2px]"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#26231F] bg-[#100F0D] flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={closeEditor} className={ADMIN_BTN_OUTLINE}>
                Cancel
              </button>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProject("draft")}
                  data-testid="project-save-draft"
                  className={ADMIN_BTN_OUTLINE}
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProject("published")}
                  data-testid="project-save-publish"
                  className={ADMIN_BTN_GOLD}
                >
                  {saving ? "Saving…" : "Publish Live"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerState.open}
        multiple={pickerState.mode === "gallery"}
        projectId={editingId && editingId !== "new" ? editingId : null}
        onClose={() => setPickerState({ open: false, mode: "gallery" })}
        onSelect={(assets) => {
          if (!assets.length) return;
          if (pickerState.mode === "cover") {
            const a = assets[0];
            setForm((prev) => ({
              ...prev,
              cover_image: a.url,
              cover_media_id: a.id,
              cover_width: a.width,
              cover_height: a.height,
              cover_alt: prev.cover_alt || a.alt || prev.title,
            }));
          } else {
            setForm((prev) => {
              const startOrder = (prev.gallery_meta || []).length;
              const added = assets.map((a, i) => ({
                media_id: a.id,
                src: a.url,
                alt: a.alt || `${prev.title || "Project"} — photograph`,
                caption: a.caption || "",
                width: a.width,
                height: a.height,
                order: startOrder + i,
              }));
              const next = [...(prev.gallery_meta || []), ...added];
              return { ...prev, gallery_meta: next, gallery: next.map((m) => m.src) };
            });
          }
        }}
      />

      {previewOpen && <ProjectPreviewModal form={form} onClose={() => setPreviewOpen(false)} />}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        message="This removes the project record from your database immediately. Associated photographs in the Media Library will remain safely preserved."
        confirmLabel="Delete Project"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
