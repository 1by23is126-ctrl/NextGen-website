import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const LOCAL_PROJECT_ASSET_RE = /^(\/assets\/projects\/.+?)\.(jpg|jpeg|png|webp)$/i;

/**
 * Returns responsive AVIF and WebP srcSet strings for local project photography,
 * or null for external URLs.
 */
export function getResponsiveImageSets(url) {
  if (!url || typeof url !== "string") return null;
  const match = url.match(LOCAL_PROJECT_ASSET_RE);
  if (!match) return null;
  const stem = match[1].replace(/-(480|960|1600)w$/i, "");
  return {
    avifSrcSet: `${stem}-480w.avif 480w, ${stem}-960w.avif 960w, ${stem}-1600w.avif 1600w`,
    webpSrcSet: `${stem}-480w.webp 480w, ${stem}-960w.webp 960w, ${stem}-1600w.webp 1600w`,
    fallbackSrc: `${stem}.webp`,
  };
}

/**
 * Safely appends image optimization parameters to Pexels or Unsplash URLs,
 * and maps local project assets to their optimized WebP representation.
 */
export function optimizeImageUrl(url, width = 1200, quality = 80) {
  if (!url || typeof url !== "string") return "";
  const localMatch = url.match(LOCAL_PROJECT_ASSET_RE);
  if (localMatch) {
    const stem = localMatch[1].replace(/-(480|960|1600)w$/i, "");
    if (width <= 520) return `${stem}-480w.webp`;
    if (width <= 1050) return `${stem}-960w.webp`;
    return `${stem}.webp`;
  }
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("images.pexels.com")) {
      parsed.searchParams.set("auto", "compress");
      parsed.searchParams.set("cs", "tinysrgb");
      parsed.searchParams.set("w", String(width));
      return parsed.toString();
    }
    if (parsed.hostname.includes("images.unsplash.com")) {
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fit", "crop");
      parsed.searchParams.set("w", String(width));
      parsed.searchParams.set("q", String(quality));
      return parsed.toString();
    }
    return url;
  } catch {
    return url;
  }
}
