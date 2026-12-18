import { FALLBACK_PROJECTS } from "@/data/catalog";

/**
 * Per-Project Ordered Photograph Collections
 * ------------------------------------------
 * Each project owns an ordered sequence of verified architectural photographs.
 * - First image (`[0]`): Signature photograph shown on Work selection & full-screen project opener.
 * - Remaining images (`[1..n]`): Uninterrupted vertical gallery sequence on the project page.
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
