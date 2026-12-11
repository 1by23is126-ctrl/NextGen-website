import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Sun, Moon, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { optimizeImageUrl } from "@/lib/utils";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import {
  ArchitecturalMask,
  ArchitecturalRule,
  CursorTiltFrame,
  FadeIn,
  ParallaxImage,
  RevealText,
} from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import BlueprintToReality from "@/components/site/BlueprintToReality";

const HERO_SLIDE_MS = 6500;

const HERO_PLATES = [
  {
    src: "https://images.pexels.com/photos/20418771/pexels-photo-20418771.jpeg",
    title: "Obsidian — A Villa Reimagined",
    location: "Bengaluru",
    slug: "obsidian-villa-bengaluru",
    alt: "Obsidian Villa living room with warm travertine and oak architecture",
  },
  {
    src: "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg",
    title: "Linden — A Sea-Facing Apartment",
    location: "Worli, Mumbai",
    slug: "linden-apartment-mumbai",
    alt: "Linden Apartment sea-facing contemporary living room",
  },
  {
    src: "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg",
    title: "Atelier — Spatial Quietude",
    location: "New Delhi",
    slug: "atelier-office-pune",
    alt: "Minimalist architectural room in warm ivory and natural linen",
  },
];

const FEATURED_FALLBACK = FALLBACK_PROJECTS.filter((p) => p.featured);

const ATELIER_DISCIPLINES = [
  {
    code: "01",
    title: "Residential Architecture",
    slug: "residential-interiors",
    note: "Private villas and apartments conceived as one continuous interior work.",
    image: "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg",
  },
  {
    code: "02",
    title: "Commercial & Hospitality",
    slug: "commercial-interiors",
    note: "Studios, workplaces, and coastal dining rooms shaped around human ritual.",
    image: "https://images.pexels.com/photos/13219418/pexels-photo-13219418.jpeg",
  },
  {
    code: "03",
    title: "Kitchens & Custom Millwork",
    slug: "modular-kitchens",
    note: "Architectural cabinetry and bespoke timber joinery built for daily use.",
    image: "https://images.pexels.com/photos/7515855/pexels-photo-7515855.png",
  },
  {
    code: "04",
    title: "Turnkey Execution",
    slug: "turnkey-solutions",
    note: "From bare shell to final styling under a single studio contract.",
    image: "https://images.pexels.com/photos/20418771/pexels-photo-20418771.jpeg",
  },
];

const MATERIAL_STUDIES = [
  {
    id: "travertine",
    code: "01",
    name: "Honed Travertine",
    note: "Vein-cut stone honed to absorb glare and age quietly beside warm oak.",
    image: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1600",
    swatch: "#E4D8C5",
  },
  {
    id: "timber",
    code: "02",
    name: "European Oak & Walnut",
    note: "Full-height joinery and solid timber furniture scaled to the room.",
    image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1600",
    swatch: "#8B6B4A",
  },
  {
    id: "plaster",
    code: "03",
    name: "Lime Plaster & Linen",
    note: "Mineral surfaces and hand-loomed weaves that soften acoustics and daylight.",
    image: "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg",
    swatch: "#EFE6D6",
  },
  {
    id: "brass",
    code: "04",
    name: "Patinated Brass & Deep Gold",
    note: "Brushed brass hardware paired with dark antique gold patinas and bronze detailing.",
    image: "https://images.unsplash.com/photo-1618219944342-824e40a13285?w=1600",
    swatch: "#7A5415",
  },
];

const CLIENT_VOICES = [
  {
    quote: "They listened more than they spoke. The result is a home that feels like us — only more composed.",
    author: "Aarav & Ishita Menon",
    context: "Obsidian Villa · Bengaluru",
    slug: "obsidian-villa-bengaluru",
  },
  {
    quote: "Every evening the apartment seems to exhale. That is the design.",
    author: "Karan Shroff",
    context: "Linden Apartment · Mumbai",
    slug: "linden-apartment-mumbai",
  },
];

const CITIES = ["BENGALURU", "MUMBAI", "NEW DELHI", "HYDERABAD", "PUNE", "GOA"];

/* -------------------------------------------------------------------------- */
/* CONCEPT A HERO: WHITE / BEIGE / GOLD MONOGRAPH + DARK GOLD FOCUS          */
/* -------------------------------------------------------------------------- */
const MonographHero = memo(function MonographHero() {
  const stageRef = useRef(null);
  const [plateIdx, setPlateIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const id = window.setInterval(() => {
      setPlateIdx((p) => (p + 1) % HERO_PLATES.length);
    }, HERO_SLIDE_MS);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion]);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  const headerY = useTransform(scrollYProgress, [0, 0.45], [0, -64]);
  const headerOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0]);

  const leftCoordX = useTransform(scrollYProgress, [0, 0.4], [0, -70]);
  const rightCoordX = useTransform(scrollYProgress, [0, 0.4], [0, 70]);
  const coordOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);

  const plateClip = useTransform(
    scrollYProgress,
    [0, 0.72],
    isMobile
      ? ["inset(42% 6% 6% 6%)", "inset(0% 0% 0% 0%)"]
      : ["inset(34% 29% 5% 29%)", "inset(0% 0% 0% 0%)"],
  );
  const imgScale = useTransform(scrollYProgress, [0, 0.78], [1.1, 1]);
  const overlayCaptionOpacity = useTransform(scrollYProgress, [0.55, 0.85], [0, 1]);
  const scrimOpacity = useTransform(scrollYProgress, [0.42, 0.82], [0, 1]);

  const activePlate = HERO_PLATES[plateIdx];

  return (
    <section
      ref={stageRef}
      data-testid="home-hero"
      className={
        prefersReducedMotion
          ? "bg-gradient-to-b from-[#FFFFFF] via-[#FCFBF8] to-[#EFE6D6] pt-24 pb-16"
          : "relative h-[185vh] bg-gradient-to-b from-[#FFFFFF] via-[#FCFBF8] to-[#EFE6D6]"
      }
    >
      <div
        className={
          prefersReducedMotion
            ? "relative"
            : "sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-between"
        }
      >
        {/* Scroll-expanding architectural plate */}
        <motion.div
          style={prefersReducedMotion ? undefined : { clipPath: plateClip }}
          className={
            prefersReducedMotion
              ? "mx-auto max-w-4xl aspect-[16/10] relative overflow-hidden border border-[#D7C7AE] bg-[#FFFFFF] p-2"
              : "absolute inset-0 z-10 overflow-hidden will-change-[clip-path]"
          }
        >
          <motion.div
            style={prefersReducedMotion ? undefined : { scale: imgScale }}
            className="relative w-full h-full will-change-transform bg-[#EFE6D6]"
          >
            <AnimatePresence mode="sync">
              <motion.img
                key={activePlate.src}
                src={optimizeImageUrl(activePlate.src, 1920, 82)}
                alt={activePlate.alt}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, clipPath: "inset(6% 0% 0% 0%)", scale: 1.04 }
                }
                animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{
                  opacity: { duration: 0.9, ease: EASING.SUBTLE },
                  clipPath: { duration: 1.0, ease: EASING.ARCHITECTURAL },
                  scale: { duration: 6.5, ease: "linear" },
                }}
                className="absolute inset-0 w-full h-full object-cover"
                loading="eager"
                decoding="async"
                fetchPriority="high"
              />
            </AnimatePresence>

            <motion.div
              style={prefersReducedMotion ? { opacity: 1 } : { opacity: scrimOpacity }}
              className="pointer-events-none absolute inset-0 ngi-hero-bottom-scrim"
            />
          </motion.div>

          {/* Revealed Full-Bleed Caption */}
          <motion.div
            style={prefersReducedMotion ? { opacity: 1 } : { opacity: overlayCaptionOpacity }}
            className="absolute inset-x-0 bottom-0 z-20 ngi-container pb-10 md:pb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-[#F7F4EF]"
          >
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#F7F4EF]/90 mb-2">
                Plate 0{plateIdx + 1} / 0{HERO_PLATES.length} &middot; {activePlate.location}
              </div>
              <div className="font-serif text-2xl sm:text-3xl md:text-5xl font-light text-[#F7F4EF]">
                {activePlate.title}
              </div>
            </div>
            <Link
              to={`/portfolio/${activePlate.slug}`}
              className="magnetic ngi-button-primary gap-3 w-fit border border-[#F7F4EF]/25"
            >
              <span>Inspect Project</span>
              <ArrowUpRight size={14} />
            </Link>
          </motion.div>
        </motion.div>

        {/* Top Sunlit Alabaster Typography */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: headerY, opacity: headerOpacity }}
          className="relative z-20 ngi-container pt-24 md:pt-28 text-center pointer-events-none"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASING.ARCHITECTURAL }}
            className="ngi-overline mb-3 md:mb-4 flex items-center justify-center text-[#9A7438]"
          >
            <ArchitecturalRule immediate />
            <span>Interior Architecture &middot; Bengaluru</span>
          </motion.div>

          <h1 className="font-serif text-[#241E18] text-[2.25rem] sm:text-5xl md:text-6xl lg:text-[4.65rem] font-light tracking-tight leading-[1.01] max-w-4xl mx-auto">
            <RevealText text="Spaces shaped by" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415] font-normal">
              <RevealText text="light, stone," immediate delay={0.22} />
            </em>{" "}
            <RevealText text="and quiet restraint." immediate delay={0.34} />
          </h1>
        </motion.div>

        {/* Flanking Architectural Coordinates & Dark Gold Actions */}
        {!prefersReducedMotion && (
          <div className="relative z-20 ngi-container pb-10 md:pb-14 flex items-end justify-between pointer-events-none">
            <motion.div
              style={{ x: leftCoordX, opacity: coordOpacity }}
              className="hidden md:block text-left space-y-2.5 max-w-[200px] pointer-events-auto"
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7A6A56]">
                12.97° N &middot; 77.59° E
              </div>
              <div className="h-px w-12 bg-[#C8A46A]" />
              <p className="text-xs leading-relaxed text-[#5E4F3D]">
                Residences, workplaces &amp; hospitality across India.
              </p>
              <Link
                to="/portfolio"
                data-testid="hero-secondary-cta"
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline hover:text-[#241E18] pt-1"
              >
                <span>View Work</span>
                <ArrowUpRight size={12} />
              </Link>
            </motion.div>

            <motion.div
              style={{ x: rightCoordX, opacity: coordOpacity }}
              className="hidden md:flex flex-col items-end text-right space-y-2.5 pointer-events-auto"
            >
              <div className="flex items-center gap-2">
                {HERO_PLATES.map((pl, i) => (
                  <button
                    key={pl.slug}
                    type="button"
                    onClick={() => setPlateIdx(i)}
                    aria-label={`Show plate ${i + 1}: ${pl.title}`}
                    className={`h-[2px] transition-all duration-300 ${
                      plateIdx === i ? "w-7 bg-[#7A5415]" : "w-3.5 bg-[#D7C7AE] hover:bg-[#9A7438]"
                    }`}
                  />
                ))}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7A6A56]">
                Est. 2013 &middot; Plate 0{plateIdx + 1}/0{HERO_PLATES.length}
              </div>
              <Link
                to="/consultation"
                data-testid="hero-primary-cta"
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline hover:text-[#241E18]"
              >
                <span>Book Consultation</span>
                <ArrowUpRight size={12} />
              </Link>
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#9A7438] pt-1">
                Scroll to expand &darr;
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
});

/* -------------------------------------------------------------------------- */
/* STUDIO INTRODUCTION + KINETIC CITIES RIBBON                                */
/* -------------------------------------------------------------------------- */
const StudioStatement = memo(function StudioStatement() {
  return (
    <section className="bg-[#FFFFFF] border-t border-[#E5DAC7]" data-testid="home-philosophy">
      <div className="ngi-container py-20 md:py-28 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end">
        <FadeIn className="lg:col-span-7">
          <div className="ngi-overline mb-5">
            <ArchitecturalRule />The Studio
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-[3.5rem] font-light tracking-tight leading-[1.08] text-[#241E18]">
            <RevealText text="We are not stylists. We are interior architects — drawing every joint, briefing daylight first." />
          </h2>
        </FadeIn>

        <FadeIn delay={0.1} className="lg:col-span-5 space-y-6">
          <p className="ngi-page-body">
            Founded in Bengaluru in 2013, NextGen Interiors is a thirteen-person studio working unhurriedly across fourteen cities. We design homes and commercial spaces that feel collected, calm, and structurally resolved.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-8">
            <Link
              to="/about"
              className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#241E18] ngi-link-underline hover:text-[#7A5415]"
            >
              <span>Inside the Studio</span>
              <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              to="/portfolio"
              className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline hover:text-[#241E18]"
            >
              <span>All Projects</span>
              <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </FadeIn>
      </div>

      {/* Edge-to-edge kinetic studio geography strip */}
      <div className="border-y border-[#D7C7AE] bg-[#EFE6D6] py-4 overflow-hidden select-none">
        <div className="ngi-marquee text-[11px] font-semibold tracking-[0.28em] uppercase text-[#5E4F3D]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center">
              {CITIES.map((city) => (
                <span key={`${dup}-${city}`} className="inline-flex items-center">
                  <span className="px-8">{city}</span>
                  <span className="w-1.5 h-1.5 bg-[#7A5415]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

/* -------------------------------------------------------------------------- */
/* CURATED EXHIBITION OF SELECTED WORKS (MUSEUM MATS + OVERLAPPING SPREADS)   */
/* -------------------------------------------------------------------------- */
const SelectedWorks = memo(function SelectedWorks({ projects }) {
  const items = (projects.length ? projects : FEATURED_FALLBACK).slice(0, 3);
  const [first, second, third] = items;

  return (
    <section className="bg-[#FCFBF8] ngi-section" data-testid="home-featured">
      <div className="ngi-container">
        <FadeIn className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-16 pb-8 border-b border-[#D7C7AE]">
          <div>
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />Selected Works
            </div>
            <h2 className="max-w-2xl font-serif text-3xl md:text-5xl font-light tracking-tight leading-[1.08] text-[#241E18]">
              <RevealText text="Built to be lived in, quietly." />
            </h2>
          </div>
          <Link
            to="/portfolio"
            className="ngi-link-underline text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A5415] hover:text-[#241E18] shrink-0"
          >
            View complete exhibition &rarr;
          </Link>
        </FadeIn>

        {/* Plate 01 — Museum Mat Panoramic Lead with Overlapping Edge Card */}
        {first && (
          <div className="mb-24 md:mb-32">
            <Link
              to={`/portfolio/${first.slug}`}
              className="group grid grid-cols-1 lg:grid-cols-12 items-center gap-8"
              data-testid={`featured-project-${first.slug}`}
            >
              <div className="lg:col-span-8">
                <CursorTiltFrame intensity={6}>
                  <div className="ngi-gallery-frame">
                    <ArchitecturalMask className="aspect-[16/10] bg-[#EFE6D6] relative">
                      <ParallaxImage
                        src={optimizeImageUrl(first.cover_image, 1500, 82)}
                        alt={first.title}
                        className="w-full h-full"
                      />
                    </ArchitecturalMask>
                  </div>
                </CursorTiltFrame>
              </div>

              <FadeIn delay={0.1} className="lg:col-span-5 lg:-ml-24 relative z-10 bg-[#FFFFFF] lg:p-10 p-6 border border-[#D7C7AE] shadow-[0_18px_42px_rgba(36,30,24,0.06)]">
                <div className="ngi-page-label text-[#7A5415]">
                  01 &middot; {first.category} &middot; {first.location}
                </div>
                <h3 className="mt-3 font-serif text-3xl md:text-5xl font-light leading-[1.08] text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                  {first.title}
                </h3>
                {first.overview && (
                  <p className="mt-4 text-sm md:text-base text-[#5E4F3D] leading-relaxed">
                    {first.overview}
                  </p>
                )}
                <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline">
                  <span>Explore case study</span>
                  <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </FadeIn>
            </Link>
          </div>
        )}

        {/* Plates 02 & 03 — Contrasting Proportions & Museum Mat Borders */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-start">
          {second && (
            <div className="md:col-span-5">
              <Link to={`/portfolio/${second.slug}`} className="group block" data-testid={`featured-project-${second.slug}`}>
                <div className="ngi-gallery-frame">
                  <ArchitecturalMask className="aspect-[4/5] bg-[#EFE6D6] relative">
                    <div className="ngi-image-zoom relative w-full h-full">
                      <img
                        src={optimizeImageUrl(second.cover_image, 1000, 82)}
                        alt={second.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241E18]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-5">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
                          Inspect Project
                        </span>
                        <ArrowUpRight size={15} className="text-[#E4C991]" />
                      </div>
                    </div>
                  </ArchitecturalMask>
                </div>
                <FadeIn delay={0.08} className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="ngi-page-label text-[#9A7438]">
                      02 &middot; {second.category} &middot; {second.location}
                    </div>
                    <h3 className="mt-2 font-serif text-2xl md:text-3xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                      {second.title}
                    </h3>
                  </div>
                  <ArrowUpRight size={18} className="mt-2 shrink-0 text-[#9A7438] group-hover:text-[#7A5415] transition-colors" />
                </FadeIn>
              </Link>
            </div>
          )}

          {third && (
            <div className="md:col-span-6 md:col-start-7 md:mt-24">
              <Link to={`/portfolio/${third.slug}`} className="group block" data-testid={`featured-project-${third.slug}`}>
                <div className="ngi-gallery-frame">
                  <ArchitecturalMask delay={0.12} className="aspect-[16/11] bg-[#EFE6D6] relative">
                    <div className="ngi-image-zoom relative w-full h-full">
                      <img
                        src={optimizeImageUrl(third.cover_image, 1100, 82)}
                        alt={third.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241E18]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-5">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
                          Inspect Project
                        </span>
                        <ArrowUpRight size={15} className="text-[#E4C991]" />
                      </div>
                    </div>
                  </ArchitecturalMask>
                </div>
                <FadeIn delay={0.14} className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="ngi-page-label text-[#9A7438]">
                      03 &middot; {third.category} &middot; {third.location}
                    </div>
                    <h3 className="mt-2 font-serif text-2xl md:text-3xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                      {third.title}
                    </h3>
                  </div>
                  <ArrowUpRight size={18} className="mt-2 shrink-0 text-[#9A7438] group-hover:text-[#7A5415] transition-colors" />
                </FadeIn>
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

/* -------------------------------------------------------------------------- */
/* INTERACTIVE EDITORIAL DISCIPLINES INDEX (HOVER PREVIEW)                    */
/* -------------------------------------------------------------------------- */
const AtelierIndex = memo(function AtelierIndex() {
  const [hovered, setHovered] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const active = ATELIER_DISCIPLINES[hovered];

  return (
    <section className="border-t border-[#D7C7AE] bg-[#EFE6D6] py-20 md:py-28 lg:py-32" data-testid="home-disciplines">
      <div className="ngi-container">
        <FadeIn className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />Practice Scope
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-light tracking-tight text-[#241E18]">
              <RevealText text="Four core disciplines, one team." />
            </h2>
          </div>
          <Link
            to="/services"
            className="ngi-link-underline text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A5415] hover:text-[#241E18] shrink-0"
          >
            All ten services &rarr;
          </Link>
        </FadeIn>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 divide-y divide-[#D7C7AE] border-y border-[#D7C7AE] bg-[#FCFBF8]/65 px-5 md:px-7">
            {ATELIER_DISCIPLINES.map((item, idx) => {
              const isActive = hovered === idx;
              return (
                <Link
                  key={item.slug}
                  to={`/services/${item.slug}`}
                  onMouseEnter={() => setHovered(idx)}
                  onFocus={() => setHovered(idx)}
                  className={`group py-7 md:py-8 flex items-center justify-between gap-6 transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-55 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-baseline gap-6 md:gap-8 transition-transform duration-500 ease-out group-hover:translate-x-3">
                    <span
                      className={`font-serif text-xl font-medium shrink-0 transition-colors ${
                        isActive ? "text-[#7A5415]" : "text-[#9A7438]"
                      }`}
                    >
                      {item.code}
                    </span>
                    <div>
                      <h3 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#5E4F3D] max-w-md">{item.note}</p>
                    </div>
                  </div>
                  <ArrowUpRight
                    size={22}
                    className={`shrink-0 transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 ${
                      isActive ? "text-[#7A5415]" : "text-[#9A7438]"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="hidden lg:block lg:col-span-5">
            <div className="ngi-gallery-frame">
              <div className="aspect-[4/5] relative overflow-hidden bg-[#EFE6D6]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={active.slug}
                    src={optimizeImageUrl(active.image, 1000, 82)}
                    alt={active.title}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0.25, clipPath: "inset(10% 0% 0% 0%)", scale: 1.07 }
                    }
                    animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.2 }}
                    transition={{ duration: 0.52, ease: EASING.ARCHITECTURAL }}
                    className="absolute inset-0 w-full h-full object-cover will-change-transform"
                    loading="lazy"
                    decoding="async"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#241E18]/65 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 flex items-baseline justify-between text-white">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E4C991]">
                    {active.code} &middot; Discipline
                  </span>
                  <span className="font-serif text-xl font-light">{active.title}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

/* -------------------------------------------------------------------------- */
/* MATERIALS & ARCHITECTURAL LIGHT SIMULATOR (5000K DAYLIGHT <-> 2700K LAMP)  */
/* -------------------------------------------------------------------------- */
const MaterialsLightStudy = memo(function MaterialsLightStudy() {
  const [selected, setSelected] = useState(0);
  const [lightMode, setLightMode] = useState("daylight");
  const prefersReducedMotion = useReducedMotion();
  const active = MATERIAL_STUDIES[selected];

  return (
    <section className="bg-[#FFFFFF] border-b border-[#D7C7AE]" data-testid="home-materials">
      <div className="ngi-container py-20 md:py-28 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div className="lg:col-span-6 order-2 lg:order-1">
          <div className="ngi-gallery-frame">
            <ArchitecturalMask className="bg-[#EFE6D6]">
              <div className="relative aspect-[5/4] overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={active.id}
                    src={optimizeImageUrl(active.image, 1200, 82)}
                    alt={active.name}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0.35, clipPath: "inset(8% 0% 0% 0%)", scale: 1.06 }
                    }
                    animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.2 }}
                    transition={{ duration: 0.55, ease: EASING.ARCHITECTURAL }}
                    className="absolute inset-0 w-full h-full object-cover transition-[filter] duration-700 will-change-transform"
                    style={{
                      filter:
                        lightMode === "evening"
                          ? "brightness(0.76) sepia(0.24) contrast(1.06) saturate(1.12)"
                          : "brightness(1.02) contrast(1.0)",
                    }}
                    loading="lazy"
                    decoding="async"
                  />
                </AnimatePresence>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-700"
                  style={{
                    opacity: lightMode === "evening" ? 0.3 : 0,
                    background: "radial-gradient(circle at 65% 35%, rgba(200,164,106,0.65), rgba(36,30,24,0.75))",
                    mixBlendMode: "multiply",
                  }}
                />

                <div className="absolute top-4 right-4 z-10 flex items-center bg-[#FCFBF8]/95 border border-[#D7C7AE] backdrop-blur-sm rounded-[2px] p-1">
                  <button
                    type="button"
                    onClick={() => setLightMode("daylight")}
                    aria-pressed={lightMode === "daylight"}
                    data-testid="light-toggle-daylight"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors rounded-[2px] ${
                      lightMode === "daylight" ? "bg-[#7A5415] text-white" : "text-[#5E4F3D] hover:text-[#241E18]"
                    }`}
                  >
                    <Sun size={12} />
                    <span>5000K Day</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightMode("evening")}
                    aria-pressed={lightMode === "evening"}
                    data-testid="light-toggle-evening"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors rounded-[2px] ${
                      lightMode === "evening" ? "bg-[#C8A46A] text-[#241E18]" : "text-[#5E4F3D] hover:text-[#241E18]"
                    }`}
                  >
                    <Moon size={12} />
                    <span>2700K Lamp</span>
                  </button>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-[#241E18]/65 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E4C991]">
                      Material Library &middot; {active.code}
                    </div>
                    <div className="font-serif text-2xl font-light mt-1">{active.name}</div>
                  </div>
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 border border-white/50 rounded-[2px] shrink-0"
                    style={{ backgroundColor: active.swatch }}
                  />
                </div>
              </div>
            </ArchitecturalMask>
          </div>
        </div>

        <FadeIn className="lg:col-span-6 order-1 lg:order-2">
          <div className="ngi-overline mb-4">
            <ArchitecturalRule />Light &amp; Material Study
          </div>
          <h2 className="font-serif text-3xl md:text-5xl font-light tracking-tight leading-[1.1] text-[#241E18]">
            <RevealText text="We design light before we draw furniture." />
          </h2>
          <p className="mt-5 text-base text-[#5E4F3D] leading-relaxed max-w-xl">
            Every stone slab, timber veneer, and mineral plaster is evaluated under shifting colour temperature—from crisp 7am daylight to warm evening lamplight.
          </p>

          <div className="mt-8 divide-y divide-[#D7C7AE] border-y border-[#D7C7AE]" role="tablist" aria-label="Material studies">
            {MATERIAL_STUDIES.map((mat, idx) => {
              const isSelected = idx === selected;
              return (
                <button
                  key={mat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelected(idx)}
                  data-testid={`material-tab-${mat.id}`}
                  className={`w-full text-left py-4 transition-colors duration-300 flex items-start justify-between gap-4 ${
                    isSelected ? "text-[#241E18]" : "text-[#7A6A56] hover:text-[#241E18]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className={`font-serif text-lg font-medium ${isSelected ? "text-[#7A5415]" : "text-[#9A7438]"}`}>
                        {mat.code}
                      </span>
                      <span className="font-serif text-xl md:text-2xl font-light">{mat.name}</span>
                    </div>
                    {isSelected && (
                      <motion.p
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28 }}
                        className="mt-2 text-sm text-[#5E4F3D] leading-relaxed max-w-lg"
                      >
                        {mat.note}
                      </motion.p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-[0.18em] shrink-0 pt-1 ${
                      isSelected ? "text-[#7A5415]" : "text-[#9A7438]"
                    }`}
                  >
                    {isSelected ? "Active" : "Inspect"}
                  </span>
                </button>
              );
            })}
          </div>
        </FadeIn>
      </div>
    </section>
  );
});

/* -------------------------------------------------------------------------- */
/* CLIENT VOICE STAGE + DARK GOLD STATEMENT CONTACT INVITATION                */
/* -------------------------------------------------------------------------- */
const ClientVoiceStage = memo(function ClientVoiceStage() {
  const [idx, setIdx] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const current = CLIENT_VOICES[idx];

  const prev = () => setIdx((i) => (i - 1 + CLIENT_VOICES.length) % CLIENT_VOICES.length);
  const next = () => setIdx((i) => (i + 1) % CLIENT_VOICES.length);

  return (
    <section className="bg-[#F5EFE6] border-b border-[#D7C7AE]" data-testid="home-testimonials">
      <div className="ngi-container py-20 md:py-28 lg:py-32 max-w-5xl">
        <div className="flex items-center justify-between gap-4 mb-10">
          <div className="ngi-overline">
            <ArchitecturalRule />In Their Words &middot; 0{idx + 1} / 0{CLIENT_VOICES.length}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous client quote"
              className="w-9 h-9 border border-[#D7C7AE] bg-[#FFFFFF] hover:border-[#7A5415] hover:text-[#7A5415] flex items-center justify-center rounded-[2px] transition-colors"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next client quote"
              className="w-9 h-9 border border-[#D7C7AE] bg-[#FFFFFF] hover:border-[#7A5415] hover:text-[#7A5415] flex items-center justify-center rounded-[2px] transition-colors"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.slug}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.38, ease: EASING.ARCHITECTURAL }}
          >
            <blockquote className="font-serif text-3xl sm:text-4xl md:text-5xl font-light leading-[1.18] text-[#241E18]">
              “{current.quote}”
            </blockquote>
            <div className="mt-8 pt-6 border-t border-[#D7C7AE] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#241E18]">{current.author}</div>
                <div className="text-xs text-[#6E604F] mt-0.5">{current.context}</div>
              </div>
              <Link
                to={`/portfolio/${current.slug}`}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline hover:text-[#241E18]"
              >
                <span>View project</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
});

const ContactInvitation = memo(function ContactInvitation() {
  return (
    <section className="bg-[#FFFFFF] py-24 md:py-32" data-testid="home-cta">
      <div className="ngi-container">
        <div className="border border-[#D7C7AE] bg-[#FCFBF8] p-8 sm:p-12 md:p-16 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <FadeIn className="max-w-2xl">
            <div className="ngi-overline mb-5">
              <ArchitecturalRule />Enquiries
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light leading-[1.06] tracking-tight text-[#241E18]">
              <RevealText text="Have a residence or commercial space in mind?" />
            </h2>
            <p className="mt-5 ngi-page-body max-w-lg">
              Schedule a ninety-minute consultation in our Bengaluru studio or begin with a short project note.
            </p>
          </FadeIn>

          <FadeIn delay={0.1} className="flex flex-wrap items-center gap-4 shrink-0">
            <Link to="/consultation" data-testid="home-cta-book" className="magnetic ngi-button-primary gap-3">
              <span>Book Consultation</span>
              <ArrowUpRight size={15} />
            </Link>
            <Link to="/contact" className="magnetic ngi-button-secondary">
              Contact Studio
            </Link>
          </FadeIn>
        </div>
      </div>
    </section>
  );
});

export default function HomePage() {
  const [projects, setProjects] = useState(FEATURED_FALLBACK);

  useEffect(() => {
    let active = true;
    api
      .get("/projects", { params: { featured: true } })
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setProjects(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div data-testid="home-page">
      <PageMeta
        title="Interior Architecture Studio"
        description="NextGen Interiors is a Bengaluru-based interior architecture studio designing considered residential, hospitality, and commercial spaces across India."
      />
      <MonographHero />
      <StudioStatement />
      <SelectedWorks projects={projects} />
      <AtelierIndex />
      <BlueprintToReality />
      <MaterialsLightStudy />
      <ClientVoiceStage />
      <ContactInvitation />
    </div>
  );
}
