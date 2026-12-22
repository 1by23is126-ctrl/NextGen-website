import { useEffect, useState } from "react";
import { Check, Search, Upload, X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError, resolveMediaUrl } from "@/lib/api";
import { bulkUploadMediaFiles } from "@/lib/mediaClient";

export const ADMIN_PLAYFAIR = { fontFamily: '"Playfair Display", Georgia, serif' };

export const ADMIN_SURFACE = "bg-[#141311] border border-[#26231F] rounded-[2px]";
export const ADMIN_INPUT =
  "w-full bg-[#1B1916] border border-[#2E2A24] focus:border-[#C8A46A] outline-none px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6E6559] rounded-[2px] transition-colors";
export const ADMIN_LABEL =
  "block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A89F91] mb-2";
export const ADMIN_BTN_GOLD =
  "inline-flex items-center justify-center gap-2 bg-[#C8A46A] hover:bg-[#D8B77E] text-[#0C0B0A] font-semibold text-[10.5px] uppercase tracking-[0.2em] px-5 py-2.5 min-h-[40px] rounded-[2px] transition-colors disabled:opacity-50";
export const ADMIN_BTN_OUTLINE =
  "inline-flex items-center justify-center gap-2 border border-[#2E2A24] bg-[#1B1916] hover:border-[#C8A46A] text-[#F5F2EB] font-semibold text-[10.5px] uppercase tracking-[0.2em] px-4 py-2.5 min-h-[40px] rounded-[2px] transition-colors disabled:opacity-50";
export const ADMIN_BTN_DANGER =
  "inline-flex items-center justify-center gap-2 border border-[#7F1D1D]/70 bg-[#450A0A]/40 hover:bg-[#7F1D1D]/60 text-[#FCA5A5] font-semibold text-[10.5px] uppercase tracking-[0.2em] px-4 py-2.5 min-h-[40px] rounded-[2px] transition-colors disabled:opacity-50";

export function formatBytes(bytes) {
  if (!bytes || Number.isNaN(Number(bytes))) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminPageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 mb-7 border-b border-[#26231F]">
      <div>
        <div className="inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C8A46A] mb-2">
          <span className="inline-block w-5 h-px bg-[#C8A46A]" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>
        <h1
          style={ADMIN_PLAYFAIR}
          className="text-3xl sm:text-4xl font-normal tracking-[-0.02em] text-[#F5F2EB]"
        >
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 text-sm text-[#A89F91] max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  details,
  confirmLabel = "Confirm",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      data-lenis-prevent
    >
      <div className="w-full max-w-md bg-[#141311] border border-[#2E2A24] rounded-[2px] p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          {danger && <AlertTriangle size={18} className="text-[#F87171] shrink-0 mt-1" />}
          <div>
            <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB]">
              {title}
            </h2>
            <p className="mt-2 text-sm text-[#A89F91] leading-relaxed">{message}</p>
            {details}
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-[#26231F] flex justify-end gap-3">
          <button type="button" onClick={onCancel} className={ADMIN_BTN_OUTLINE} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={danger ? ADMIN_BTN_DANGER : ADMIN_BTN_GOLD}
          >
            {loading ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable Dark Media Library Picker with direct multi-upload & single/multi selection.
 */
export function MediaPickerModal({
  open,
  multiple = false,
  projectId = null,
  onSelect,
  onClose,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const load = async (qVal = search) => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/media", { params: { q: qVal || undefined, limit: 80 } });
      setItems(data?.items || []);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed loading media library");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setSelectedIds([]);
      load("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const toggleItem = (asset) => {
    if (!multiple) {
      onSelect([asset]);
      onClose();
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(asset.id) ? prev.filter((x) => x !== asset.id) : [...prev, asset.id],
    );
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type?.startsWith("image/"));
    if (!files.length) return;
    setUploading(true);
    const { uploaded, errors } = await bulkUploadMediaFiles(files, {
      project_id: projectId || undefined,
    });
    setUploading(false);
    if (uploaded.length) {
      toast.success(`Uploaded ${uploaded.length} photograph${uploaded.length > 1 ? "s" : ""}`);
      setItems((prev) => [...uploaded, ...prev]);
      if (!multiple && uploaded[0]) {
        onSelect([uploaded[0]]);
        onClose();
        return;
      }
      setSelectedIds((prev) => [...prev, ...uploaded.map((u) => u.id)]);
    }
    if (errors.length) {
      toast.error(`${errors.length} upload(s) failed: ${errors[0].error}`);
    }
  };

  const confirmMultiple = () => {
    const chosen = items.filter((item) => selectedIds.includes(item.id));
    if (chosen.length) {
      onSelect(chosen);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      data-lenis-prevent
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#141311] border border-[#2E2A24] rounded-[2px]">
        <div className="px-6 py-4 border-b border-[#26231F] flex items-center justify-between gap-4">
          <div>
            <h2 style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB]">
              {multiple ? "Select Photographs" : "Select Photograph"}
            </h2>
            <p className="text-xs text-[#A89F91]">
              Choose from persistent Media Library or upload new high-resolution originals
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="text-[#A89F91] hover:text-[#F5F2EB] p-1.5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-3.5 border-b border-[#26231F] flex flex-wrap items-center gap-3 bg-[#100F0D]">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E6559]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                load(e.target.value);
              }}
              placeholder="Search filename, alt text, tags…"
              className={`${ADMIN_INPUT} pl-9`}
            />
          </div>
          <label className={`${ADMIN_BTN_GOLD} cursor-pointer`}>
            <Upload size={14} />
            <span>{uploading ? "Uploading…" : "Upload New"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple={multiple}
              disabled={uploading}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
              className="sr-only"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-6" data-lenis-prevent>
          {loading ? (
            <div className="py-16 text-center text-sm text-[#A89F91]">Loading Media Library…</div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#A89F91]">
              No uploaded media found yet. Click <strong>Upload New</strong> to add photographs.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {items.map((asset) => {
                const selected = selectedIds.includes(asset.id);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggleItem(asset)}
                    className={`group text-left bg-[#1B1916] border rounded-[2px] overflow-hidden transition-colors ${
                      selected ? "border-[#C8A46A]" : "border-[#2E2A24] hover:border-[#C8A46A]/60"
                    }`}
                  >
                    <div className="aspect-[16/10] bg-[#0C0B0A] relative overflow-hidden">
                      <img
                        src={resolveMediaUrl(asset.variants?.w480?.url || asset.url)}
                        alt={asset.alt || asset.filename}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {selected && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-[#C8A46A] text-[#0C0B0A] rounded-[2px] flex items-center justify-center">
                          <Check size={14} />
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="text-xs text-[#F5F2EB] truncate">{asset.filename}</div>
                      <div className="mt-1 text-[10px] text-[#A89F91]">
                        {asset.width}&times;{asset.height} &middot; {formatBytes(asset.bytes)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {multiple && (
          <div className="px-6 py-4 border-t border-[#26231F] flex items-center justify-between bg-[#100F0D]">
            <span className="text-xs text-[#A89F91]">{selectedIds.length} selected</span>
            <div className="flex gap-3">
              <button type="button" onClick={onClose} className={ADMIN_BTN_OUTLINE}>
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={confirmMultiple}
                className={ADMIN_BTN_GOLD}
              >
                Add Selected Photographs
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
