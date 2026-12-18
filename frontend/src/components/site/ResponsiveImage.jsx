import React, { memo } from "react";
import { getResponsiveImageSets, optimizeImageUrl } from "@/lib/utils";

/**
 * Renders a <picture> element with AVIF and WebP responsive srcSet sources
 * for local project photography, falling back to an optimized <img>.
 */
const ResponsivePicture = memo(function ResponsivePicture({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 80vw, 1200px",
  width = 1600,
  quality = 84,
  className = "",
  pictureClassName = "block w-full h-full",
  loading = "lazy",
  decoding = "async",
  fetchPriority,
  style,
}) {
  const sets = getResponsiveImageSets(src);
  const fallback = sets ? sets.fallbackSrc : optimizeImageUrl(src, width, quality);

  return (
    <picture className={pictureClassName}>
      {sets && (
        <>
          <source type="image/avif" srcSet={sets.avifSrcSet} sizes={sizes} />
          <source type="image/webp" srcSet={sets.webpSrcSet} sizes={sizes} />
        </>
      )}
      <img
        src={fallback}
        alt={alt}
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
