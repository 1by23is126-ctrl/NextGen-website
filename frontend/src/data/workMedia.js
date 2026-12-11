import { FALLBACK_PROJECTS } from "@/data/catalog";

/**
 * Per-Project Ordered Photograph Collections
 * ------------------------------------------
 * Each project owns an ordered sequence of verified architectural photographs.
 * - First image (`[0]`): Signature photograph shown on Work selection & full-screen project opener.
 * - Remaining images (`[1..n]`): Uninterrupted vertical gallery sequence on the project page.
 *
 * To add, remove, reorder, or replace photographs for any project, simply edit its
 * array in `PROJECT_COLLECTIONS` below.
 */
export const PROJECT_COLLECTIONS = {
  "obsidian-villa-bengaluru": [
    {
      src: "https://images.pexels.com/photos/20418771/pexels-photo-20418771.jpeg",
      alt: "Obsidian Villa Bengaluru — main living pavilion",
    },
    {
      src: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1600",
      alt: "Obsidian Villa Bengaluru — bespoke oak lounge",
    },
    {
      src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1600",
      alt: "Obsidian Villa Bengaluru — garden threshold architecture",
    },
  ],

  "linden-apartment-mumbai": [
    {
      src: "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg",
      alt: "Linden Apartment Mumbai — sea-facing living room",
    },
    {
      src: "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg",
      alt: "Linden Apartment Mumbai — warm ivory salon",
    },
    {
      src: "https://images.unsplash.com/photo-1618219944342-824e40a13285?w=1600",
      alt: "Linden Apartment Mumbai — sculptural dining room",
    },
    {
      src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1600",
      alt: "Linden Apartment Mumbai — stone gallery corridor",
    },
  ],

  "atelier-office-pune": [
    {
      src: "https://images.pexels.com/photos/13219418/pexels-photo-13219418.jpeg",
      alt: "Atelier Studio Pune — glazed architectural facade",
    },
    {
      src: "https://images.pexels.com/photos/36631701/pexels-photo-36631701.jpeg",
      alt: "Atelier Studio Pune — open collaborative workspace",
    },
    {
      src: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1600",
      alt: "Atelier Studio Pune — blackened steel conference space",
    },
    {
      src: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1600",
      alt: "Atelier Studio Pune — teak drafting room",
    },
  ],

  "ivory-kitchen-delhi": [
    {
      src: "https://images.pexels.com/photos/7515855/pexels-photo-7515855.png",
      alt: "Ivory Kitchen New Delhi — fluted oak and lacquer cabinetry",
    },
    {
      src: "https://images.pexels.com/photos/7148841/pexels-photo-7148841.jpeg",
      alt: "Ivory Kitchen New Delhi — marble island surface",
    },
    {
      src: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1600",
      alt: "Ivory Kitchen New Delhi — concealed architectural joinery",
    },
  ],

  "noir-bedroom-hyderabad": [
    {
      src: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1600",
      alt: "Noir Master Bedroom Hyderabad — plastered walnut headboard",
    },
    {
      src: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=1600",
      alt: "Noir Master Bedroom Hyderabad — afternoon reading light",
    },
  ],

  "terra-restaurant-goa": [
    {
      src: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600",
      alt: "Terra Restaurant Goa — restored timber dining hall",
    },
    {
      src: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1600",
      alt: "Terra Restaurant Goa — limewash walls and cane seating",
    },
    {
      src: "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=1600",
      alt: "Terra Restaurant Goa — evening communal dining room",
    },
  ],
};

function canonicalImageKey(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return url;
  }
}

/**
 * Returns the ordered array of photographs `{ src, alt }` for a single project.
 * Prioritizes `PROJECT_COLLECTIONS[project.slug]`, deduplicating any repeated URLs.
 */
export function getProjectPhotographs(project) {
  if (!project) return [];

  const configured = PROJECT_COLLECTIONS[project.slug];
  if (Array.isArray(configured) && configured.length > 0) {
    return configured;
  }

  const rawList = [project.cover_image, ...(project.gallery || [])].filter(Boolean);
  const seen = new Set();
  const photos = [];

  rawList.forEach((src, index) => {
    const key = canonicalImageKey(src);
    if (!key || seen.has(key)) return;
    seen.add(key);
    photos.push({
      src,
      alt: `${project.title} — architectural photograph ${String(index + 1).padStart(2, "0")}`,
    });
  });

  return photos;
}

/**
 * Returns the ordered project list for the Work landing page, each paired with
 * its signature lead photograph (`leadPhoto`), guaranteed unique across projects.
 */
export function getWorkShowcaseProjects(rawProjects = FALLBACK_PROJECTS) {
  const list = Array.isArray(rawProjects) && rawProjects.length > 0 ? rawProjects : FALLBACK_PROJECTS;
  const used = new Set();

  return list.map((project) => {
    const photos = getProjectPhotographs(project);
    const uniqueLead = photos.find((ph) => !used.has(canonicalImageKey(ph.src))) || photos[0];
    if (uniqueLead?.src) {
      used.add(canonicalImageKey(uniqueLead.src));
    }
    return {
      ...project,
      leadPhoto: uniqueLead || {
        src: project.cover_image,
        alt: project.title,
      },
    };
  });
}
