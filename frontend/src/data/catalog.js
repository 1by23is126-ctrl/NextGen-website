// Verified studio project and journal records mirrored from backend/server.py
// Used for immediate first-paint resilience and graceful offline/API fallback.

export const STUDIO_STATS = {
  projects_completed: 240,
  years_experience: 12,
  cities: 14,
  team_members: 13,
};

export const FALLBACK_PROJECTS = [
  {
    slug: "shilpa-vijay-residence",
    title: "Shilpa Vijay's Residence",
    category: "residence",
    location: "Nagarbhavi, Bengaluru",
    year: 2025,
    area: "3,800 sq ft",
    duration: "9 months",
    cover_image: "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    gallery: [
      "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
      "/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg",
      "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator.jpg",
      "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
      "/assets/projects/shilpa-vijay-residence/06-utility-balcony-wet-kitchen.jpg",
      "/assets/projects/shilpa-vijay-residence/07-balcony-dining-glimpse.jpg",
      "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg",
    ],
    overview:
      "A multi-level family residence in Nagarbhavi, Bengaluru, shaped around fluted walnut joinery, veined marble surfaces, sage fluted niches, and warm architectural cove lighting.",
    challenge:
      "Unify an expansive multi-floor layout — complete with a private elevator, open kitchen, utility terrace, and upper study lounge — into one calm, cohesive material language.",
    concept:
      "Continuous warm stone flooring, fluted timber panelling, and concealed linear lighting link every threshold from the carved teak entrance through the bedroom suites.",
    materials: ["Fluted walnut", "Veined marble", "Matte greige lacquer", "Sage fluted panelling", "Warm cove LED"],
    timeline_phases: [
      { phase: "Discovery & Concept", duration: "4 weeks" },
      { phase: "Design Development", duration: "8 weeks" },
      { phase: "Procurement", duration: "10 weeks" },
      { phase: "Execution", duration: "14 weeks" },
      { phase: "Styling & Handover", duration: "2 weeks" },
    ],
    testimonial_quote: "Every corner of the house feels effortless — from the staircase lighting to the quiet warmth of the kitchen.",
    testimonial_author: "Shilpa & Vijay, Homeowners · Nagarbhavi",
    featured: true,
  },
  {
    slug: "prasad-residence",
    title: "Prasad's Residence",
    category: "residence",
    location: "Tarikere, Chikkamagaluru",
    year: 2025,
    area: "3,400 sq ft",
    duration: "8 months",
    cover_image: "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
    gallery: [
      "/assets/projects/prasad-residence/02-living-botanical-relief-wall.jpg",
      "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
      "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg",
      "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg",
      "/assets/projects/prasad-residence/06-dining-walnut-crockery-unit.jpg",
      "/assets/projects/prasad-residence/07-dining-backlit-vanity-console.jpg",
      "/assets/projects/prasad-residence/08-dining-to-living-vista.jpg",
    ],
    overview:
      "A sunlit residence in Tarikere, Chikkamagaluru, defined by a bespoke brass and fluted-glass screen, travertine and oak millwork, botanical wall reliefs, and a coffered timber dining ceiling.",
    challenge:
      "Maintain visual openness and daylight across the living and dining volumes while giving each gathering space its own architectural intimacy.",
    concept:
      "A sculptural brass-framed fluted-glass partition filters daylight between the living lounge and eight-seat dining room, echoed by warm travertine plinths and custom walnut cabinetry.",
    materials: ["Brushed brass", "Fluted glass", "Honed travertine", "Natural oak & walnut", "Botanical wall relief"],
    timeline_phases: [
      { phase: "Discovery & Concept", duration: "3 weeks" },
      { phase: "Design Development", duration: "8 weeks" },
      { phase: "Procurement", duration: "8 weeks" },
      { phase: "Execution", duration: "13 weeks" },
      { phase: "Styling & Handover", duration: "2 weeks" },
    ],
    testimonial_quote: "The fluted glass partition and dining room have become the heart of our home.",
    testimonial_author: "Prasad, Homeowner · Tarikere",
    featured: true,
  },
];

export const FALLBACK_BLOG_POSTS = [
  {
    id: "seed-quiet-luxury",
    title: "The Quiet Luxury of Restraint",
    slug: "quiet-luxury-of-restraint",
    excerpt: "Why the most composed homes we design are often the ones with the fewest objects in them.",
    cover_image: "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    content:
      "There is a particular silence we try to design into every project — the silence of a room that has had everything unnecessary taken out of it. It is the hardest brief in interior architecture, because subtraction has no upper bound. You can keep removing forever.\n\nIn our studio we have a phrase: *one moment per room*. A single sculptural object, a single material gesture, a single piece of millwork that deserves a full pause. Everything else is the supporting cast.\n\nThis is not minimalism. Minimalism is an aesthetic. Restraint is an editorial discipline — the same discipline that separates a great magazine spread from a busy one.\n\nThe homes we love most, years after handover, are not the ones where we added the most. They are the ones where we knew when to stop.",
    category: "Philosophy",
    read_time: 4,
    author: "NextGen Studio",
    published: true,
  },
  {
    id: "seed-travertine",
    title: "Material Diaries — Travertine & Fluted Timber",
    slug: "material-diaries-travertine",
    excerpt: "A field guide to pairing natural veined stone with fluted oak and brushed brass.",
    cover_image: "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
    content:
      "Travertine is having a moment, and like most moments, it will end. The question for any studio that specifies it now is: can we use it in a way that will still feel correct in ten years?\n\nWe think the answer lies in three quiet rules.\n\n**Rule one — choose the right cut.** Vein-cut travertine reads contemporary and disciplined. Cross-cut reads like a 1970s hotel lobby. There is a place for both, but they are not interchangeable.\n\n**Rule two — let it touch warm materials.** Travertine against a cold metal can look clinical. Travertine against oak, against linen, against patinated brass — it becomes architecture.\n\n**Rule three — finish matters.** A honed finish is almost always the answer. Polished travertine is a finish from another era.",
    category: "Materials",
    read_time: 6,
    author: "NextGen Studio",
    published: true,
  },
  {
    id: "seed-future-client",
    title: "A Letter to a Future Client",
    slug: "letter-to-a-future-client",
    excerpt: "Notes from twelve years of designing homes, written for someone who has not yet found us.",
    cover_image: "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
    content:
      "Dear Future Client,\n\nYou will spend more time thinking about your home over the next year than you have in any year previous. This is normal. A home, for most people, is the single largest design project of a lifetime.\n\nBefore we meet, three things.\n\n**One — bring us moods, not images.** We do not want a folder of Pinterest pins. We want a description of how you want to feel on a Tuesday evening. The image library is our job.\n\n**Two — tell us your dealbreakers early.** Every project has them. A child with sensory needs. An aging parent moving in. A cat that climbs everything. These are not edge cases; they are the brief.\n\n**Three — trust the discomfort.** The middle of a renovation is the worst part of a renovation. We will get you to the other side.",
    category: "Practice",
    read_time: 5,
    author: "Founder, NextGen Studio",
    published: true,
  },
  {
    id: "seed-on-light",
    title: "On Light, Mostly",
    slug: "on-light-mostly",
    excerpt: "Why we now design lighting before we design anything else — and what that has changed.",
    cover_image: "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
    content:
      "Five years ago we designed light at the end of a project, after the millwork and the upholstery and the art. Now we design it first.\n\nThe shift came from realising that almost every emotion in an interior — calm, intimacy, focus, joy — is a function of light. Not of furniture, not of finish. Of light.\n\nWe now write a lighting brief before we draw a plan. How does this room behave at 7am? At 4pm? At 10pm? What does the ceiling look like when the sun goes? What is the room's relationship to its own shadow?\n\nThe answers reshape everything that follows.",
    category: "Craft",
    read_time: 4,
    author: "Lead Designer, NextGen Studio",
    published: true,
  },
  {
    id: "seed-older-home",
    title: "Designing Kitchens as Living Architecture",
    slug: "renovating-older-home-slowly",
    excerpt: "How concealed joinery, stone peninsulas, and warm under-cabinet light integrate the kitchen into the home.",
    cover_image: "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
    content:
      "Most renovation timelines are written by impatience. Six months. Four months. Sometimes ninety days.\n\nWe have done those projects and we have done their opposite. The opposite — a renovation that takes a year, sometimes longer — is almost always the better building.\n\nTime lets you change your mind. Time lets a wall be plastered three times until it is right. Time lets a piece of stone be replaced when it arrives wrong. Time lets you live in a room before it is finished and notice the things drawings cannot show.\n\nThe fast renovation is a financial product. The slow renovation is a home.",
    category: "Practice",
    read_time: 5,
    author: "NextGen Studio",
    published: true,
  },
];
