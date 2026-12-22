/* global describe, test, expect, beforeEach, afterEach */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import {
  getLocalImageMeta,
  getResponsiveImageSets,
  optimizeImageUrl,
} from "@/lib/utils";
import { getProjectPhotographs, getWorkShowcaseProjects } from "@/data/workMedia";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { formatApiError } from "@/lib/api";
import ResponsivePicture from "@/components/site/ResponsiveImage";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe("Image Optimization & Quality Manifest", () => {
  test("serves original JPG directly without fake 1600w descriptors for Project 1 (1024w)", () => {
    const sets = getResponsiveImageSets(
      "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    );
    expect(sets).not.toBeNull();
    expect(sets.isLowRes).toBe(true);
    expect(sets.width).toBe(1024);
    expect(sets.height).toBe(438);
    expect(sets.webpSrcSet).toBeNull();
    expect(sets.avifSrcSet).toBeNull();
    expect(sets.fallbackSrc).toBe(
      "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    );
  });

  test("serves original JPG directly without fake 960w or 1600w descriptors for Prasad 903w assets", () => {
    const sets = getResponsiveImageSets(
      "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
    );
    expect(sets).not.toBeNull();
    expect(sets.isLowRes).toBe(true);
    expect(sets.width).toBe(903);
    expect(sets.height).toBe(508);
    expect(sets.webpSrcSet).toBeNull();
    expect(sets.fallbackSrc).toBe(
      "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
    );
  });

  test("exposes full 2822w master and AVIF/WebP variants for high-res Prasad assets", () => {
    const sets = getResponsiveImageSets(
      "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
    );
    expect(sets).not.toBeNull();
    expect(sets.isLowRes).toBe(false);
    expect(sets.width).toBe(2822);
    expect(sets.height).toBe(1588);
    expect(sets.avifSrcSet).toContain("1600w");
    expect(sets.fallbackSrcSet).toContain("2822w");
  });

  test("optimizeImageUrl preserves original JPG for constrained-res large renders", () => {
    const url = optimizeImageUrl(
      "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
      1500,
    );
    expect(url).toBe(
      "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    );
  });

  test("getLocalImageMeta resolves stem regardless of variant suffix", () => {
    const meta = getLocalImageMeta(
      "/assets/projects/prasad-residence/04-brass-fluted-glass-partition-960w.webp",
    );
    expect(meta).toEqual({ w: 2822, h: 1588, maxW: 2822 });
  });
});

describe("Project Collections & API Helpers", () => {
  test("every project has ordered photographs and unique lead photo", () => {
    const showcase = getWorkShowcaseProjects(FALLBACK_PROJECTS);
    expect(showcase.length).toBeGreaterThanOrEqual(2);
    const leadSrcs = showcase.map((p) => p.leadPhoto?.src);
    expect(new Set(leadSrcs).size).toBe(leadSrcs.length);
    showcase.forEach((p) => {
      const photos = getProjectPhotographs(p);
      expect(photos.length).toBeGreaterThanOrEqual(8);
    });
  });

  test("formatApiError handles string, Pydantic array, and null", () => {
    expect(formatApiError(null)).toMatch(/something went wrong/i);
    expect(formatApiError("Invalid credentials")).toBe("Invalid credentials");
    expect(formatApiError([{ msg: "Field required" }])).toBe("Field required");
  });
});

describe("ResponsivePicture Rendering", () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  test("renders intrinsic width/height and original JPG directly for Project 1", () => {
    act(() => {
      root.render(
        <ResponsivePicture
          src="/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg"
          alt="Living pavilion"
          sizes="100vw"
        />,
      );
    });
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img.getAttribute("src")).toBe(
      "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    );
    expect(img.getAttribute("width")).toBe("1024");
    expect(img.getAttribute("height")).toBe("438");
    expect(img.getAttribute("alt")).toBe("Living pavilion");
    const sources = container.querySelectorAll("source");
    expect(sources.length).toBe(0); // Direct original JPG without lossy WebP/AVIF override
  });

  test("renders AVIF + WebP + 2822w master for high-res Project 2", () => {
    act(() => {
      root.render(
        <ResponsivePicture
          src="/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg"
          alt="Living lounge"
          sizes="100vw"
        />,
      );
    });
    const img = container.querySelector("img");
    expect(img.getAttribute("width")).toBe("2822");
    expect(img.getAttribute("height")).toBe("1588");
    const sources = container.querySelectorAll("source");
    expect(sources.length).toBe(2);
    expect(sources[0].getAttribute("type")).toBe("image/avif");
    expect(sources[1].getAttribute("type")).toBe("image/webp");
  });
});
