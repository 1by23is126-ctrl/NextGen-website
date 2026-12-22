import React, { memo } from "react";
import { resolveMediaUrl } from "@/lib/api";
import { getResponsiveImageSets, optimizeImageUrl } from "@/lib/utils";

/**
 * Renders a <picture> element with truthful AVIF, WebP, and high-res master
 * srcSet sources, intrinsic width/height for zero CLS, and automatic external optimization.
 */
const ResponsivePicture = memo(function ResponsivePicture({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 80vw, 1200px",
  width,
  height,
  quality = 84,
  className = "",
  pictureClassName = "block w-full h-full",
  loading = "lazy",
  decoding = "async",
  fetchPriority,
  preferMaster = false,
  style,
}) {
  const extraMeta = width && height ? { width, height } : undefined;
  const sets = getResponsiveImageSets(src, extraMeta);

  if (sets) {
    const useOriginalDirect = sets.isLowRes;
    return (
      <picture className={pictureClassName}>
        {!useOriginalDirect && !preferMaster && sets.avifSrcSet && (
          <source type="image/avif" srcSet={sets.avifSrcSet} sizes={sizes} />
        )}
        {!useOriginalDirect && !preferMaster && sets.webpSrcSet && (
          <source type="image/webp" srcSet={sets.webpSrcSet} sizes={sizes} />
        )}
        <img
          src={sets.fallbackSrc}
          srcSet={!useOriginalDirect && sets.fallbackSrcSet ? sets.fallbackSrcSet : undefined}
          sizes={!useOriginalDirect && sets.fallbackSrcSet ? sizes : undefined}
          alt={alt}
          width={sets.width}
          height={height || sets.height}
          className={className}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          style={style}
        />
      </picture>
    );
  }

  const resolvedSrc = resolveMediaUrl(src);
  const isExternalOptimizable =
    typeof resolvedSrc === "string" &&
    (resolvedSrc.includes("images.unsplash.com") || resolvedSrc.includes("images.pexels.com"));
  const externalSrcSet = isExternalOptimizable
    ? `${optimizeImageUrl(resolvedSrc, 480, quality)} 480w, ${optimizeImageUrl(resolvedSrc, 960, quality)} 960w, ${optimizeImageUrl(resolvedSrc, width, quality)} ${width}w`
    : undefined;

  return (
    <picture className={pictureClassName}>
      <img
        src={optimizeImageUrl(resolvedSrc, width, quality)}
        srcSet={externalSrcSet}
        sizes={externalSrcSet ? sizes : undefined}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        style={style}
      />
    </picture>
  );
});

export default ResponsivePicture;
