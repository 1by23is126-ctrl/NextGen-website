import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { resolveMediaUrl } from "@/lib/api";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const LOCAL_PROJECT_ASSET_RE = /^(\/assets\/projects\/.+?)\.(jpg|jpeg|png|webp)$/i;
const CMS_MEDIA_RE = /\/api\/media\/([a-fA-F0-9-]+)/;

/**
 * Verified native dimensions & available high-res masters for local project photography.
 * Prevents the browser from selecting non-existent or upscaled width descriptors.
 */
export const LOCAL_IMAGE_META = {
  "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase": { w: 1024, h: 438, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase": { w: 1024, h: 438, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/03-living-dining-vista": { w: 1024, h: 438, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator": { w: 1024, h: 576, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation": { w: 1024, h: 475, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/06-utility-balcony-wet-kitchen": { w: 1024, h: 472, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/07-balcony-dining-glimpse": { w: 1024, h: 475, maxW: 1024 },
  "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook": { w: 1024, h: 475, maxW: 1024 },

  "/assets/projects/prasad-residence/01-living-lounge-fluted-screen": { w: 2822, h: 1588, maxW: 2822 },
  "/assets/projects/prasad-residence/02-living-botanical-relief-wall": { w: 2822, h: 1588, maxW: 2822 },
  "/assets/projects/prasad-residence/03-living-travertine-tv-wall": { w: 903, h: 508, maxW: 903 },
  "/assets/projects/prasad-residence/04-brass-fluted-glass-partition": { w: 2822, h: 1588, maxW: 2822 },
  "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling": { w: 903, h: 508, maxW: 903 },
  "/assets/projects/prasad-residence/06-dining-walnut-crockery-unit": { w: 2822, h: 1588, maxW: 2822 },
  "/assets/projects/prasad-residence/07-dining-backlit-vanity-console": { w: 903, h: 508, maxW: 903 },
  "/assets/projects/prasad-residence/08-dining-to-living-vista": { w: 2822, h: 1588, maxW: 2822 },
};

export function getImageStem(url) {
  if (!url || typeof url !== "string") return null;
  const match = url.match(LOCAL_PROJECT_ASSET_RE);
  if (!match) return null;
  return match[1].replace(/-(480|960|1600)w$/i, "");
}

export function getLocalImageMeta(url, extraMeta) {
  const stem = getImageStem(url);
  if (stem && LOCAL_IMAGE_META[stem]) {
    return LOCAL_IMAGE_META[stem];
  }
  if (extraMeta && extraMeta.width && extraMeta.height) {
    return {
      w: Number(extraMeta.width),
      h: Number(extraMeta.height),
      maxW: Number(extraMeta.width),
    };
  }
  return null;
}

function appendWidthParam(baseUrl, w) {
  const resolved = resolveMediaUrl(baseUrl);
  const sep = resolved.includes("?") ? "&" : "?";
  return `${resolved}${sep}w=${w}`;
}

/**
 * Returns truthful responsive AVIF, WebP, and high-res master srcSet strings
 * for local static project photography and dynamic CMS media assets.
 */
export function getResponsiveImageSets(url, extraMeta) {
  if (typeof url === "string" && CMS_MEDIA_RE.test(url)) {
    const origW = extraMeta?.width ? Number(extraMeta.width) : 1600;
    const origH = extraMeta?.height ? Number(extraMeta.height) : 900;
    const fullUrl = resolveMediaUrl(url);
    const isLowRes = origW <= 1024;
    if (isLowRes) {
      return {
        avifSrcSet: null,
        webpSrcSet: null,
        fallbackSrcSet: null,
        fallbackSrc: fullUrl,
        width: origW,
        height: origH,
        isLowRes: true,
      };
    }
    const candidates = [480, 960, 1600].filter((w) => w < origW);
    const webpSet = [
      ...candidates.map((w) => `${appendWidthParam(url, w)} ${w}w`),
      `${fullUrl} ${origW}w`,
    ].join(", ");
    return {
      avifSrcSet: null,
      webpSrcSet: webpSet,
      fallbackSrcSet: webpSet,
      fallbackSrc: fullUrl,
      width: origW,
      height: origH,
      isLowRes: false,
    };
  }

  const stem = getImageStem(url);
  if (!stem) return null;
  const meta = LOCAL_IMAGE_META[stem];

  // Constrained-res originals (<= 1024w): serve the original un-recompressed JPG directly
  if (meta && meta.maxW <= 1024) {
    return {
      avifSrcSet: null,
      webpSrcSet: null,
      fallbackSrcSet: null,
      fallbackSrc: `${stem}.jpg`,
      width: meta.w,
      height: meta.h,
      isLowRes: true,
    };
  }

  return {
    avifSrcSet: `${stem}-480w.avif 480w, ${stem}-960w.avif 960w, ${stem}-1600w.avif 1600w`,
    webpSrcSet: `${stem}-480w.webp 480w, ${stem}-960w.webp 960w, ${stem}-1600w.webp 1600w`,
    fallbackSrcSet: `${stem}-960w.webp 960w, ${stem}-1600w.webp 1600w, ${stem}.jpg ${meta ? meta.maxW : 2822}w`,
    fallbackSrc: `${stem}.jpg`,
    width: meta ? meta.w : 1600,
    height: meta ? meta.h : 900,
    isLowRes: false,
  };
}

/**
 * Safely appends image optimization parameters to Pexels, Unsplash, CMS, or local URLs.
 */
export function optimizeImageUrl(url, width = 1200, quality = 82) {
  if (!url || typeof url !== "string") return "";
  if (CMS_MEDIA_RE.test(url)) {
    if (width <= 520) return appendWidthParam(url, 480);
    if (width <= 1000) return appendWidthParam(url, 960);
    return resolveMediaUrl(url);
  }
  const stem = getImageStem(url);
  if (stem) {
    const meta = LOCAL_IMAGE_META[stem];
    if (width <= 520) return `${stem}-480w.webp`;
    if (width <= 1000) return `${stem}-960w.webp`;
    if (meta && meta.maxW <= 1024) return `${stem}.jpg`;
    if (meta && meta.maxW >= 2400 && width >= 1700) return `${stem}.jpg`;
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
