import { api, formatApiError } from "@/lib/api";

const VARIANT_WIDTHS = [480, 960, 1600];

/**
 * Generates non-upscaled WebP variants using browser Canvas so uploads carry
 * optimized responsive variants alongside the untouched original file.
 */
async function createClientWebpVariants(file) {
  if (typeof window === "undefined" || !file || !file.type?.startsWith("image/")) {
    return {};
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const variants = {};
        if (!w || !h) {
          resolve(variants);
          return;
        }
        for (const targetW of VARIANT_WIDTHS) {
          if (targetW >= w) continue;
          const targetH = Math.max(1, Math.round((h * targetW) / w));
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const blob = await new Promise((resBlob) =>
            canvas.toBlob((b) => resBlob(b), "image/webp", 0.84),
          );
          if (blob) {
            variants[targetW] = blob;
          }
        }
        resolve(variants);
      } catch {
        resolve({});
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({});
    };
    img.src = objectUrl;
  });
}

async function buildUploadFormData(file, meta = {}) {
  const formData = new FormData();
  formData.append("file", file);
  if (meta.alt !== undefined) formData.append("alt", meta.alt);
  if (meta.caption !== undefined) formData.append("caption", meta.caption);
  if (meta.project_id) formData.append("project_id", meta.project_id);
  if (meta.tags !== undefined) formData.append("tags", meta.tags);

  const variants = await createClientWebpVariants(file);
  Object.entries(variants).forEach(([widthKey, blob]) => {
    formData.append(`variant_${widthKey}`, blob, `v-${widthKey}.webp`);
  });
  return formData;
}

export async function uploadMediaFile(file, meta = {}) {
  const formData = await buildUploadFormData(file, meta);
  const { data } = await api.post("/admin/media/upload", formData, { timeout: 60000 });
  return data;
}

export async function bulkUploadMediaFiles(files, meta = {}, onProgress) {
  const uploaded = [];
  const errors = [];
  for (let i = 0; i < files.length; i += 1) {
    const f = files[i];
    try {
      const asset = await uploadMediaFile(f, meta);
      uploaded.push(asset);
    } catch (err) {
      errors.push({
        filename: f.name,
        error: formatApiError(err.response?.data?.detail) || err.message || "Upload failed",
      });
    }
    if (onProgress) onProgress(i + 1, files.length);
  }
  return { uploaded, errors };
}

export async function replaceMediaFile(mediaId, file) {
  const formData = await buildUploadFormData(file);
  const { data } = await api.post(`/admin/media/${mediaId}/replace`, formData, { timeout: 60000 });
  return data;
}
