import { memo } from "react";

const LOGO_ASSETS = {
  full: {
    light: "/assets/brand/nextgen-logo-light-full.png",
    dark: "/assets/brand/nextgen-logo-dark-full.png",
    original: "/assets/brand/nextgen-logo-original.jpg",
    width: 732,
    height: 536,
  },
  nav: {
    light: "/assets/brand/nextgen-logo-nav-light.png",
    dark: "/assets/brand/nextgen-logo-nav-dark.png",
    width: 732,
    height: 480,
  },
  monogram: {
    light: "/assets/brand/ng-monogram-light.png",
    dark: "/assets/brand/ng-monogram-dark.png",
    width: 430,
    height: 288,
  },
};

/**
 * Official NextGen Interiors brand mark image component.
 * Preserves exact original artwork, proportions, and gold finish across
 * dark (`original` / `dark` transparent) and light (`light` transparent) surfaces.
 */
const BrandLogo = memo(function BrandLogo({
  variant = "nav",
  tone = "light",
  className = "",
  alt = "NextGen Interiors — Designing Spaces. Elevating Lifestyles.",
  loading = "eager",
}) {
  const preset = LOGO_ASSETS[variant] || LOGO_ASSETS.nav;
  const src = preset[tone] || preset.light;
  const isOriginal = variant === "full" && tone === "original";

  return (
    <img
      src={src}
      alt={alt}
      width={isOriginal ? 1024 : preset.width}
      height={isOriginal ? 1024 : preset.height}
      loading={loading}
      decoding="async"
      draggable={false}
      className={`select-none object-contain ${className}`}
    />
  );
});

export default BrandLogo;
