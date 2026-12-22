import React, { memo } from "react";
import { getResponsiveImageSets, optimizeImageUrl } from "@/lib/utils";

/**
 * Renders a <picture> element with truthful AVIF, WebP, and high-res master
 * srcSet sources, intrinsic width/height for zero CLS, and automatic external optimization.
 */
const ResponsivePicture = memo(function ResponsivePicture({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 80vw, 1200px",
  width = 1600,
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
  const sets = getResponsiveImageSets(src);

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

  // External URLs (e.g., Unsplash / Pexels)
  const isExternalOptimizable =
    typeof src === "string" &&
    (src.includes("images.unsplash.com") || src.includes("images.pexels.com"));
  const externalSrcSet = isExternalOptimizable
    ? `${optimizeImageUrl(src, 480, quality)} 480w, ${optimizeImageUrl(src, 960, quality)} 960w, ${optimizeImageUrl(src, width, quality)} ${width}w`
    : undefined;

  return (
    <picture className={pictureClassName}>
      <img
        src={optimizeImageUrl(src, width, quality)}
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
