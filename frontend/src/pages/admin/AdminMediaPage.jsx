import { useEffect, useState } from "react";
import {
  Copy,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
  HardDrive,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError, resolveMediaUrl } from "@/lib/api";
import { bulkUploadMediaFiles, replaceMediaFile } from "@/lib/mediaClient";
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
  formatBytes,
} from "@/components/admin/AdminUI";

export default function AdminMediaPage() {
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [selected, setSelected] = useState(null);
  const [editMeta, setEditMeta] = useState({ alt: "", caption: "", tags: "" });
  const [savingMeta, setSavingMeta] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = async (qVal = search, projVal = projectFilter, unusedVal = unusedOnly, offsetVal = 0) => {
    setLoading(true);
    try {
      const [mediaRes, projRes] = await Promise.all([
        api.get("/admin/media", {
          params: {
            q: qVal || undefined,
            project_id: projVal !== "all" ? projVal : undefined,
            unused: unusedVal || undefined,
            limit: 60,
            offset: offsetVal,
          },
        }),
        projects.length === 0 ? api.get("/admin/projects") : Promise.resolve({ data: projects }),
      ]);
      const batch = mediaRes.data?.items || [];
      setItems((prev) => (offsetVal === 0 ? batch : [...prev, ...batch]));
      setTotalCount(mediaRes.data?.total ?? batch.length);
      if (projects.length === 0 && Array.isArray(projRes.data)) {
        setProjects(projRes.data);
      }
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed loading media library");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll("", "all", false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBulkFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type?.startsWith("image/"));
    if (!files.length) return;
    setUploading(true);
    setUploadProgress({ done: 0, total: files.length });
    const { uploaded, errors } = await bulkUploadMediaFiles(
      files,
      { project_id: projectFilter !== "all" ? projectFilter : undefined },
      (done, total) => setUploadProgress({ done, total }),
    );
    setUploading(false);
    setUploadProgress(null);
    if (uploaded.length) {
      toast.success(`Uploaded ${uploaded.length} photograph${uploaded.length > 1 ? "s" : ""}`);
      setItems((prev) => [...uploaded, ...prev]);
      setTotalCount((c) => c + uploaded.length);
    }
    if (errors.length) {
      toast.error(`${errors.length} upload(s) failed: ${errors[0].error}`);
    }
  };

  const openInspector = (asset) => {
    setSelected(asset);
    setEditMeta({
      alt: asset.alt || "",
      caption: asset.caption || "",
      tags: (asset.tags || []).join(", "),
    });
  };

  const saveInspectorMeta = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSavingMeta(true);
    try {
      const tags = editMeta.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const { data } = await api.patch(`/admin/media/${selected.id}`, {
        alt: editMeta.alt,
        caption: editMeta.caption,
        tags,
      });
      setItems((prev) => prev.map((it) => (it.id === data.id ? { ...it, ...data } : it)));
      setSelected((prev) => (prev ? { ...prev, ...data } : prev));
      toast.success("Metadata saved");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed updating metadata");
    } finally {
      setSavingMeta(false);
    }
  };

  const handleReplace = async (file) => {
    if (!selected || !file) return;
    setSavingMeta(true);
    try {
      const updated = await replaceMediaFile(selected.id, file);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? { ...it, ...updated } : it)));
      setSelected((prev) => (prev ? { ...prev, ...updated } : prev));
      toast.success("Photograph replaced across persistent store and linked projects");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Replace failed");
    } finally {
      setSavingMeta(false);
    }
  };

  const requestDelete = async (asset, force = false) => {
    setDeleting(true);
    try {
      await api.delete(`/admin/media/${asset.id}`, { params: force ? { force: true } : undefined });
      setItems((prev) => prev.filter((it) => it.id !== asset.id));
      setTotalCount((c) => Math.max(0, c - 1));
      if (selected?.id === asset.id) setSelected(null);
      setDeleteConfirm(null);
      toast.success("Photograph deleted");
    } catch (err) {
      if (err.response?.status === 409) {
        setDeleteConfirm({
          asset,
          references: err.response?.data?.detail?.references || [],
        });
      } else {
        toast.error(formatApiError(err.response?.data?.detail) || "Delete failed");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 lg:p-10" data-testid="admin-media-page">
      <AdminPageHeader
        eyebrow="Persistent Asset Vault"
        title="Media Library"
        subtitle="Original-resolution photographs with responsive WebP variants stored persistently across server restarts."
        actions={
          <label className={`${ADMIN_BTN_GOLD} cursor-pointer`}>
            <Upload size={14} />
            <span>
              {uploading && uploadProgress
                ? `Uploading ${uploadProgress.done}/${uploadProgress.total}…`
                : "Upload Photographs"}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={uploading}
              data-testid="media-bulk-upload-input"
              onChange={(e) => {
                handleBulkFiles(e.target.files);
                e.target.value = "";
              }}
              className="sr-only"
            />
          </label>
        }
      />

      {/* Dropzone & Filter Strip */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleBulkFiles(e.dataTransfer.files);
        }}
        className="border border-dashed border-[#2E2A24] hover:border-[#C8A46A]/60 bg-[#141311] px-6 py-5 mb-6 rounded-[2px] flex flex-wrap items-center justify-between gap-4 transition-colors"
      >
        <div className="flex items-center gap-3 text-sm text-[#A89F91]">
          <HardDrive size={18} className="text-[#C8A46A] shrink-0" />
          <span>
            Drag and drop JPEG, PNG, WebP, or AVIF photographs (up to 15 MB each). Originals remain untouched while WebP variants are generated automatically.
          </span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E6559]">
          {totalCount} Assets Stored
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6559]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              loadAll(e.target.value, projectFilter, unusedOnly);
            }}
            placeholder="Search filename, alt text, tags…"
            className={`${ADMIN_INPUT} pl-9`}
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            loadAll(search, e.target.value, unusedOnly);
          }}
          aria-label="Filter media by project"
          className="bg-[#1B1916] border border-[#2E2A24] focus:border-[#C8A46A] px-3.5 py-2.5 text-xs text-[#F5F2EB] rounded-[2px]"
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.id || p.slug} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            const next = !unusedOnly;
            setUnusedOnly(next);
            loadAll(search, projectFilter, next);
          }}
          className={`px-3.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] rounded-[2px] border transition-colors ${
            unusedOnly
              ? "bg-[#C8A46A] text-[#0C0B0A] border-[#C8A46A]"
              : "bg-[#141311] text-[#A89F91] border-[#26231F] hover:border-[#C8A46A]/60"
          }`}
        >
          Unused Only
        </button>
      </div>

      {/* Asset Grid */}
      {loading ? (
        <div className={`${ADMIN_SURFACE} py-16 text-center text-sm text-[#A89F91]`}>
          Loading Media Library…
        </div>
      ) : items.length === 0 ? (
        <div className={`${ADMIN_SURFACE} py-16 text-center text-sm text-[#A89F91]`}>
          No photographs uploaded yet. Drag images above or click <strong>Upload Photographs</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((asset) => {
            const variantKeys = Object.keys(asset.variants || {});
            return (
              <div
                key={asset.id}
                data-testid={`media-card-${asset.id}`}
                className={`${ADMIN_SURFACE} overflow-hidden flex flex-col justify-between group hover:border-[#C8A46A]/60 transition-colors`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openInspector(asset)}
                    className="block w-full aspect-[16/10] bg-[#0C0B0A] overflow-hidden relative text-left"
                  >
                    <img
                      src={resolveMediaUrl(asset.variants?.w480?.url || asset.url)}
                      alt={asset.alt || asset.filename}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      loading="lazy"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] bg-[#0C0B0A]/80 text-[#C8A46A] border border-[#C8A46A]/30 rounded-[2px]">
                      {asset.storage_backend || "gridfs"}
                    </span>
                    {asset.in_use && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] bg-[#13261B]/90 text-[#86EFAC] border border-[#2D5A3F] rounded-[2px]">
                        In Use
                      </span>
                    )}
                  </button>

                  <div className="p-4">
                    <div className="text-sm font-medium text-[#F5F2EB] truncate">{asset.filename}</div>
                    <div className="mt-1 text-xs text-[#A89F91]">
                      {asset.width}&times;{asset.height}px &middot; {formatBytes(asset.bytes)}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {variantKeys.map((vk) => (
                        <span
                          key={vk}
                          className="px-1.5 py-0.5 text-[9px] uppercase tracking-[0.12em] bg-[#1B1916] border border-[#26231F] text-[#A89F91] rounded-[2px]"
                        >
                          {vk === "original" ? "orig" : vk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#26231F] flex items-center justify-between gap-2 bg-[#100F0D]">
                  <button
                    type="button"
                    onClick={() => openInspector(asset)}
                    className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A46A] hover:underline"
                  >
                    Inspect / Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (asset.in_use) {
                        requestDelete(asset, false);
                      } else {
                        setDeleteConfirm({ asset, references: [] });
                      }
                    }}
                    aria-label={`Delete ${asset.filename}`}
                    data-testid={`media-delete-${asset.id}`}
                    className="text-[#6E6559] hover:text-[#FCA5A5] p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inspector Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          data-lenis-prevent
        >
          <div className="w-full max-w-lg h-full bg-[#141311] border-l border-[#26231F] flex flex-col">
            <div className="px-6 py-4 border-b border-[#26231F] flex items-center justify-between bg-[#100F0D]">
              <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB] truncate pr-4">
                {selected.filename}
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close inspector"
                className="text-[#A89F91] hover:text-[#F5F2EB] p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6" data-lenis-prevent>
              <div className="bg-[#0C0B0A] border border-[#2E2A24] rounded-[2px] overflow-hidden">
                <img
                  src={resolveMediaUrl(selected.url)}
                  alt={selected.alt || selected.filename}
                  className="w-full h-auto max-h-[300px] object-contain mx-auto"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#1B1916] border border-[#26231F] p-3.5 rounded-[2px]">
                <div>
                  <span className="text-[#6E6559] block">Dimensions</span>
                  <span className="text-[#F5F2EB] font-medium">
                    {selected.width} &times; {selected.height} px
                  </span>
                </div>
                <div>
                  <span className="text-[#6E6559] block">Original Size</span>
                  <span className="text-[#F5F2EB] font-medium">{formatBytes(selected.bytes)}</span>
                </div>
                <div>
                  <span className="text-[#6E6559] block">Format</span>
                  <span className="text-[#F5F2EB] font-medium">{selected.mime_type}</span>
                </div>
                <div>
                  <span className="text-[#6E6559] block">Storage</span>
                  <span className="text-[#C8A46A] font-medium uppercase">{selected.storage_backend}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(resolveMediaUrl(selected.url));
                    toast.success("Copied URL to clipboard");
                  }}
                  className={`${ADMIN_BTN_OUTLINE} flex-1`}
                >
                  <Copy size={13} />
                  <span>Copy URL</span>
                </button>
                <label className={`${ADMIN_BTN_GOLD} flex-1 cursor-pointer`}>
                  <RefreshCw size={13} />
                  <span>Replace File</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    data-testid="media-replace-input"
                    onChange={(e) => {
                      handleReplace(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              <form onSubmit={saveInspectorMeta} className="space-y-4">
                <div>
                  <label htmlFor="media-alt" className={ADMIN_LABEL}>Alt Description</label>
                  <input
                    id="media-alt"
                    value={editMeta.alt}
                    onChange={(e) => setEditMeta({ ...editMeta, alt: e.target.value })}
                    className={ADMIN_INPUT}
                  />
                </div>
                <div>
                  <label htmlFor="media-caption" className={ADMIN_LABEL}>Caption</label>
                  <input
                    id="media-caption"
                    value={editMeta.caption}
                    onChange={(e) => setEditMeta({ ...editMeta, caption: e.target.value })}
                    className={ADMIN_INPUT}
                  />
                </div>
                <div>
                  <label htmlFor="media-tags" className={ADMIN_LABEL}>Tags (comma separated)</label>
                  <input
                    id="media-tags"
                    value={editMeta.tags}
                    onChange={(e) => setEditMeta({ ...editMeta, tags: e.target.value })}
                    placeholder="living room, walnut, residence"
                    className={ADMIN_INPUT}
                  />
                </div>
                <div className="flex justify-between gap-3 pt-3 border-t border-[#26231F]">
                  <button
                    type="button"
                    onClick={() => requestDelete(selected, false)}
                    className={ADMIN_BTN_DANGER}
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                  <button type="submit" disabled={savingMeta} className={ADMIN_BTN_GOLD}>
                    {savingMeta ? "Saving…" : "Save Metadata"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteConfirm)}
        title={
          deleteConfirm?.references?.length
            ? "Photograph is referenced by live content"
            : `Delete "${deleteConfirm?.asset?.filename}"?`
        }
        message={
          deleteConfirm?.references?.length
            ? "This image is currently linked in published or draft work. Deleting it may leave broken image links unless you replace it first."
            : "This permanently removes the original binary and all WebP variants from persistent storage."
        }
        details={
          deleteConfirm?.references?.length ? (
            <ul className="mt-3 space-y-1 text-xs text-[#E4C991] bg-[#1B1916] border border-[#2E2A24] p-3 rounded-[2px]">
              {deleteConfirm.references.map((r) => (
                <li key={`${r.type}-${r.id}`}>
                  {r.type.toUpperCase()}: {r.title}
                </li>
              ))}
            </ul>
          ) : null
        }
        confirmLabel={deleteConfirm?.references?.length ? "Force Delete Anyway" : "Delete Photograph"}
        danger
        loading={deleting}
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={() => requestDelete(deleteConfirm.asset, Boolean(deleteConfirm?.references?.length))}
      />
      {!loading && items.length < totalCount && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => loadAll(search, projectFilter, unusedOnly, items.length)}
            className={ADMIN_BTN_OUTLINE}
          >
            Load More ({items.length} of {totalCount})
          </button>
        </div>
      )}
    </div>
  );
}
