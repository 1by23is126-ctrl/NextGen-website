import { FALLBACK_PROJECTS } from "@/data/catalog";

/**
 * Curated offline alt copy for seeded static residences.
 * Live database updates (`gallery_meta` / `gallery` / `cover_image`) always take
 * precedence so CMS gallery additions, removals, and reordering reflect immediately.
 */
export const PROJECT_COLLECTIONS = {
  "shilpa-vijay-residence": [
    {
      src: "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — main living pavilion, staircase, and fluted walnut TV wall",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — fluted walnut and marble media wall with illuminated glass display",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — open-plan living and dining perspective with sage fluted niche",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — carved timber main entrance and black marble elevator surround",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — matte greige modular kitchen with marble backsplash and cove lighting",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/06-utility-balcony-wet-kitchen.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — utility wet-kitchen balcony with teak open shelving and glass balustrade",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/07-balcony-dining-glimpse.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — sunlit utility terrace looking into the formal dining room",
    },
    {
      src: "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg",
      alt: "Shilpa Vijay's Residence, Nagarbhavi — upper lounge window seat, curved waterfall desk, and backlit shelving",
    },
  ],

  "prasad-residence": [
    {
      src: "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
      alt: "Prasad's Residence, Tarikere — main living lounge with brass fluted-glass screen and botanical relief",
    },
    {
      src: "/assets/projects/prasad-residence/02-living-botanical-relief-wall.jpg",
      alt: "Prasad's Residence, Tarikere — living room feature wall with gold botanical relief and cognac leather seating",
    },
    {
      src: "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
      alt: "Prasad's Residence, Tarikere — fluted oak and travertine media wall with floating stone plinth",
    },
    {
      src: "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg",
      alt: "Prasad's Residence, Tarikere — bespoke brass and fluted-glass architectural room divider",
    },
    {
      src: "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg",
      alt: "Prasad's Residence, Tarikere — formal eight-seat dining room beneath a coffered timber ceiling",
    },
    {
      src: "/assets/projects/prasad-residence/06-dining-walnut-crockery-unit.jpg",
      alt: "Prasad's Residence, Tarikere — custom walnut crockery and display cabinetry with curved detailing",
    },
    {
      src: "/assets/projects/prasad-residence/07-dining-backlit-vanity-console.jpg",
      alt: "Prasad's Residence, Tarikere — backlit marble dining vanity console with fluted wall panelling and sconces",
    },
    {
      src: "/assets/projects/prasad-residence/08-dining-to-living-vista.jpg",
      alt: "Prasad's Residence, Tarikere — axial vista from the dining table through the fluted glass screen",
    },
  ],
};

const SEEDED_ALT_BY_SRC = Object.values(PROJECT_COLLECTIONS)
  .flat()
  .reduce((acc, item) => {
    acc[item.src] = item.alt;
    return acc;
  }, {});

function canonicalImageKey(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const parsed = new URL(url, "https://nextgen.local");
    return `${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return url;
  }
}

/**
 * Returns the ordered array of photographs `{ src, alt, caption, width, height }`
 * prioritizing live database `cover_image` + `gallery_meta` / `gallery` so CMS edits
 * propagate immediately to all public views.
 */
export function getProjectPhotographs(project) {
  if (!project) return [];

  const galleryMeta = Array.isArray(project.gallery_meta)
    ? [...project.gallery_meta].sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0))
    : [];

  const rawEntries = [];
  if (project.cover_image) {
    rawEntries.push({
      src: project.cover_image,
      alt:
        project.cover_alt ||
        SEEDED_ALT_BY_SRC[project.cover_image] ||
        `${project.title} — ${project.location || "Architectural lead photograph"}`,
      caption: "",
      width: project.cover_width || undefined,
      height: project.cover_height || undefined,
      media_id: project.cover_media_id || null,
    });
  }

  if (galleryMeta.length > 0) {
    galleryMeta.forEach((item, idx) => {
      if (!item?.src) return;
      rawEntries.push({
        src: item.src,
        alt:
          item.alt ||
          SEEDED_ALT_BY_SRC[item.src] ||
          `${project.title} — photograph ${String(idx + 2).padStart(2, "0")}`,
        caption: item.caption || "",
        width: item.width || undefined,
        height: item.height || undefined,
        media_id: item.media_id || undefined,
      });
    });
  } else if (Array.isArray(project.gallery) && project.gallery.length > 0) {
    project.gallery.forEach((src, idx) => {
      if (!src) return;
      rawEntries.push({
        src,
        alt:
          SEEDED_ALT_BY_SRC[src] ||
          `${project.title} — architectural photograph ${String(idx + 2).padStart(2, "0")}`,
      });
    });
  } else if (PROJECT_COLLECTIONS[project.slug]) {
    return PROJECT_COLLECTIONS[project.slug];
  }

  const seen = new Set();
  const photos = [];
  rawEntries.forEach((entry) => {
    const key = canonicalImageKey(entry.src);
    if (!key || seen.has(key)) return;
    seen.add(key);
    photos.push(entry);
  });

  return photos;
}

/**
 * Returns ordered projects for the Work showcase paired with their lead photograph (`leadPhoto`).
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
