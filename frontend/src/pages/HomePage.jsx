import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Sun, Moon, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { getLocalImageMeta } from "@/lib/utils";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import {
  ArchitecturalMask,
  ArchitecturalRule,
  FadeIn,
  ParallaxImage,
  RevealText,
} from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import ResponsivePicture from "@/components/site/ResponsiveImage";

const BlueprintToReality = lazy(() => import("@/components/site/BlueprintToReality"));

const HERO_SLIDE_MS = 6500;
const HERO_CROSSFADE_S = 1.0;

const HERO_PLATES = [
  {
    src: "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
    video: "/assets/projects/prasad-residence/hero-walkthrough.mp4",
    title: "Prasad's Residence",
    location: "Tarikere, Chikkamagaluru",
    slug: "prasad-residence",
    durationMs: 12000,
    alt: "Prasad's Residence architectural walkthrough — living lounge with brass fluted-glass partition and bespoke seating",
  },
  {
    src: "/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg",
    video: "/assets/projects/shilpa-vijay-residence/hero-walkthrough.mp4",
    title: "Shilpa Vijay's Residence",
    location: "Nagarbhavi, Bengaluru",
    slug: "shilpa-vijay-residence",
    durationMs: 17000,
    alt: "Shilpa Vijay's Residence architectural walkthrough — living pavilion, staircase, and fluted walnut media wall",
  },
];

const FEATURED_FALLBACK = FALLBACK_PROJECTS.filter((p) => p.featured);

const ATELIER_DISCIPLINES = [
  {
    code: "01",
    title: "Residential Architecture",
    slug: "residential-interiors",
    note: "Private residences conceived as one continuous interior work.",
    image: "/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg",
  },
  {
    code: "02",
    title: "Commercial & Hospitality",
    slug: "commercial-interiors",
    note: "Studios, workplaces, and dining rooms shaped around human ritual.",
    image: "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg",
  },
  {
    code: "03",
    title: "Kitchens & Custom Millwork",
    slug: "modular-kitchens",
    note: "Architectural cabinetry and bespoke timber joinery built for daily use.",
    image: "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
  },
  {
    code: "04",
    title: "Turnkey Execution",
    slug: "turnkey-solutions",
    note: "From bare shell to final styling under a single studio contract.",
    image: "/assets/projects/prasad-residence/02-living-botanical-relief-wall.jpg",
  },
];

const MATERIAL_STUDIES = [
  {
    id: "travertine",
    code: "01",
    name: "Honed Travertine",
    note: "Vein-cut stone honed to absorb glare and age quietly beside warm oak.",
    image: "/assets/projects/prasad-residence/03-living-travertine-tv-wall.jpg",
    swatch: "#E4D8C5",
  },
  {
    id: "timber",
    code: "02",
    name: "European Oak & Walnut",
    note: "Full-height fluted joinery and solid timber millwork scaled to the room.",
    image: "/assets/projects/shilpa-vijay-residence/02-living-tv-walnut-showcase.jpg",
    swatch: "#8B6B4A",
  },
  {
    id: "plaster",
    code: "03",
    name: "Lime Plaster & Linen",
    note: "Mineral surfaces and layered drapery that soften acoustics and daylight.",
    image: "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg",
    swatch: "#EFE6D6",
  },
  {
    id: "brass",
    code: "04",
    name: "Patinated Brass & Fluted Glass",
    note: "Brushed brass framing paired with fluted glass and warm architectural detailing.",
    image: "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg",
    swatch: "#7A5415",
  },
];

const CLIENT_VOICES = [
  {
    quote: "Every corner of the house feels effortless — from the staircase lighting to the quiet warmth of the kitchen.",
    author: "Shilpa & Vijay",
    context: "Shilpa Vijay's Residence · Nagarbhavi, Bengaluru",
    slug: "shilpa-vijay-residence",
  },
  {
    quote: "The fluted glass partition and dining room have become the heart of our home.",
    author: "Prasad",
    context: "Prasad's Residence · Tarikere, Chikkamagaluru",
    slug: "prasad-residence",
  },
];

const CITIES = ["BENGALURU", "MUMBAI", "NEW DELHI", "HYDERABAD", "PUNE", "GOA"];

function canStreamHeroVideo() {
  if (typeof navigator === "undefined") return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType && ["slow-2g", "2g"].includes(conn.effectiveType)) return false;
  return true;
}

function renderHeroProjectTitle(title) {
  const marker = " Residence";
  if (title.endsWith(marker)) {
    const owner = title.slice(0, -marker.length);
    return (
      <>
        <span>{owner}</span>{" "}
        <em className="italic font-normal text-[#F2E4CC]">Residence</em>
      </>
    );
  }
  return title;
}

/* -------------------------------------------------------------------------- */
/* PERSISTENT HERO PLATE (SEAMLESS PRELOADED VIDEO + ZERO-FLICKER BACKING)    */
/* -------------------------------------------------------------------------- */
const HeroMediaPlate = memo(function HeroMediaPlate({
  plate,
  isActive,
  isFirstPaint,
  preloadMode,
  onReady,
  onAdvance,
}) {
  const videoRef = useRef(null);
  const advanceTriggeredRef = useRef(false);
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const onAdvanceRef = useRef(onAdvance);
  const onReadyRef = useRef(onReady);
  onAdvanceRef.current = onAdvance;
  onReadyRef.current = onReady;

  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [playback, setPlayback] = useState("pending");

  const shouldRenderVideo = Boolean(plate.video && !videoFailed);

  const tryPlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !isActiveRef.current) return;
    const p = vid.play();
    if (p && typeof p.then === "function") {
      p.then(() => setPlayback("playing")).catch(() => {
        // Autoplay refused by the browser: show the video's own first frame, paused, and say so.
        setPlayback("blocked");
        setVideoReady(true);
      });
    }
  }, []);

  // The video is revealed only once its first frame is decoded (and presented, where supported).
  const markReady = useCallback(() => {
    const vid = videoRef.current;
    onReadyRef.current?.();
    if (vid && isActiveRef.current && vid.paused) tryPlay();
    if (vid && typeof vid.requestVideoFrameCallback === "function" && isActiveRef.current) {
      vid.requestVideoFrameCallback(() => setVideoReady(true));
    } else {
      setVideoReady(true);
    }
  }, [tryPlay]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !shouldRenderVideo) return undefined;

    if (vid.readyState >= 2) {
      markReady();
    }

    if (isActive) {
      advanceTriggeredRef.current = false;
      if (vid.readyState >= 2 && vid.currentTime > 0.25) {
        try {
          vid.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is fully seekable
        }
      }
      tryPlay();
      return undefined;
    }

    const pauseTimer = window.setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    }, HERO_CROSSFADE_S * 1000 + 100);

    return () => window.clearTimeout(pauseTimer);
  }, [isActive, shouldRenderVideo, markReady, tryPlay]);

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !isActive || advanceTriggeredRef.current) return;
    if (Number.isFinite(vid.duration) && vid.duration > 2) {
      const remaining = vid.duration - vid.currentTime;
      if (remaining <= HERO_CROSSFADE_S) {
        advanceTriggeredRef.current = true;
        onAdvanceRef.current?.();
      }
    }
  };

  const handleEnded = () => {
    if (!isActive || advanceTriggeredRef.current) return;
    advanceTriggeredRef.current = true;
    onAdvanceRef.current?.();
  };

  return (
    <m.div
      aria-hidden={!isActive}
      initial={false}
      animate={{
        opacity: isActive ? 1 : 0,
        scale: isActive ? 1 : 1.02,
      }}
      transition={{
        opacity: { duration: isFirstPaint && isActive ? 0 : HERO_CROSSFADE_S, ease: EASING.ARCHITECTURAL },
        scale: { duration: isFirstPaint && isActive ? 0 : 1.25, ease: EASING.ARCHITECTURAL },
      }}
      style={{ zIndex: isActive ? 2 : 1 }}
      className="absolute inset-0 w-full h-full"
    >
      {/* The video itself is the hero visual: no poster and no still image layer.
          A still is rendered ONLY if the video file genuinely fails to load. */}
      {shouldRenderVideo ? (
        <video
          ref={videoRef}
          src={plate.video}
          aria-label={plate.alt}
          data-hero-video={plate.slug}
          data-playback={playback}
          autoPlay={isActive}
          muted
          playsInline
          preload={preloadMode}
          onLoadedData={markReady}
          onCanPlay={markReady}
          onPlaying={() => {
            setPlayback("playing");
            setVideoReady(true);
          }}
          onError={() => setVideoFailed(true)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ease-out ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : (
        <ResponsivePicture
          src={plate.src}
          alt={plate.alt}
          sizes="(max-width: 1024px) 1400px, 100vw"
          pictureClassName="absolute inset-0 w-full h-full"
          className="w-full h-full object-cover"
          loading="eager"
        />
      )}
    </m.div>
  );
});

/* -------------------------------------------------------------------------- */
/* HERO: ALABASTER MONOGRAPH + SCROLL-EXPANDING PLATE                         */
/* -------------------------------------------------------------------------- */
const MonographHero = memo(function MonographHero() {
  const stageRef = useRef(null);
  const [plateIdx, setPlateIdx] = useState(0);
  const [hasInteractedOrCycled, setHasInteractedOrCycled] = useState(false);
  const [preloadSecondary, setPreloadSecondary] = useState(false);
  const [captionInteractive, setCaptionInteractive] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion || !canStreamHeroVideo()) return undefined;
    // Ensure the second project video buffers promptly even if plate 1 triggers onCanPlay late
    const fallbackTimer = window.setTimeout(() => setPreloadSecondary(true), 1200);
    return () => window.clearTimeout(fallbackTimer);
  }, [prefersReducedMotion]);

  const handlePrimaryReady = useCallback(() => {
    setPreloadSecondary(true);
  }, []);

  const advancePlate = useCallback(() => {
    setHasInteractedOrCycled(true);
    setPlateIdx((p) => (p + 1) % HERO_PLATES.length);
  }, []);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile((prev) => (prev === mobile ? prev : mobile));
    };
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const activePlateCfg = HERO_PLATES[plateIdx];
    const duration = activePlateCfg?.video ? activePlateCfg.durationMs : HERO_SLIDE_MS;
    const id = window.setTimeout(() => {
      advancePlate();
    }, duration);
    return () => window.clearTimeout(id);
  }, [plateIdx, prefersReducedMotion, advancePlate]);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  const headerY = useTransform(scrollYProgress, [0, 0.45], [0, -64]);
  const headerOpacity = useTransform(scrollYProgress, [0, 0.34], [1, 0]);

  const leftCoordX = useTransform(scrollYProgress, [0, 0.4], [0, -70]);
  const rightCoordX = useTransform(scrollYProgress, [0, 0.4], [0, 70]);
  const coordOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);

  const plateClip = useTransform(
    scrollYProgress,
    [0, 0.72],
    isMobile
      ? ["inset(48% 6% 6% 6%)", "inset(0% 0% 0% 0%)"]
      : ["inset(40% 29% 5% 29%)", "inset(0% 0% 0% 0%)"],
  );
  const imgScale = useTransform(scrollYProgress, [0, 0.78], [1.05, 1]);
  const overlayCaptionOpacity = useTransform(scrollYProgress, [0.55, 0.85], [0, 1]);
  const scrimOpacity = useTransform(scrollYProgress, [0.42, 0.82], [0, 1]);

  useEffect(() => {
    return scrollYProgress.on("change", (v) => {
      const next = v > 0.55;
      setCaptionInteractive((prev) => (prev === next ? prev : next));
    });
  }, [scrollYProgress]);

  const activePlate = HERO_PLATES[plateIdx];

  if (prefersReducedMotion) {
    return (
      <section
        ref={stageRef}
        data-testid="home-hero"
        className="bg-gradient-to-b from-[#FFFFFF] via-[#FCFBF8] to-[#EFE6D6] pt-28 md:pt-32 pb-16"
      >
        <div className="ngi-container text-center">
          <div className="ngi-overline mb-3 md:mb-4 flex items-center justify-center">
            <ArchitecturalRule immediate />
            <span>Interior Architecture &middot; Bengaluru</span>
          </div>
          <h1 className="font-serif text-[#241E18] text-[2.15rem] sm:text-5xl md:text-6xl lg:text-[4.35rem] font-light tracking-tight leading-[1.03] max-w-4xl mx-auto">
            Spaces shaped by <em className="text-[#7A5415] font-normal">light, stone,</em> and quiet restraint.
          </h1>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
            <Link
              to="/portfolio"
              data-testid="hero-secondary-cta"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline hover:text-[#241E18]"
            >
              <span>View Work</span>
              <ArrowUpRight size={12} />
            </Link>
            <Link
              to="/consultation"
              data-testid="hero-primary-cta"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#241E18] ngi-link-underline hover:text-[#7A5415]"
            >
              <span>Book Consultation</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>

        <div className="ngi-container mt-10">
          <div className="mx-auto max-w-5xl aspect-[16/10] relative overflow-hidden border border-[#D7C7AE] bg-[#EFE6D6]">
            <ResponsivePicture
              src={activePlate.src}
              alt={activePlate.alt}
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="w-full h-full object-cover"
              loading="eager"
              decoding="sync"
              fetchPriority="high"
            />
            <div className="pointer-events-none absolute inset-0 ngi-hero-bottom-scrim" />
            <div className="absolute inset-x-0 bottom-0 p-6 md:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-[#FAF7F2]">
              <div>
                <div className="inline-flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#E4C991] mb-2">
                  <span className="inline-block w-5 h-px bg-[#E4C991]/80" aria-hidden="true" />
                  <span>Plate 0{plateIdx + 1} / 0{HERO_PLATES.length} &middot; {activePlate.location}</span>
                </div>
                <div
                  data-testid="hero-project-title"
                  style={{
                    fontFamily: '"Playfair Display", Georgia, serif',
                    textShadow: "0 1px 18px rgba(16, 16, 15, 0.28)",
                  }}
                  className="text-[1.85rem] sm:text-[2.5rem] md:text-[3.15rem] font-normal tracking-[-0.02em] leading-[1.02] text-[#FAF7F2]"
                >
                  {renderHeroProjectTitle(activePlate.title)}
                </div>
              </div>
              <Link
                to={`/portfolio/${activePlate.slug}`}
                className="ngi-button-primary gap-3 w-fit border border-[#F7F4EF]/25"
              >
                <span>Inspect Project</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={stageRef}
      data-testid="home-hero"
      className="relative h-[185vh] bg-gradient-to-b from-[#FFFFFF] via-[#FCFBF8] to-[#EFE6D6]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-between">
        {/* Scroll-expanding architectural plate */}
        <m.div
          style={{ clipPath: plateClip }}
          className="absolute inset-0 z-10 overflow-hidden will-change-[clip-path]"
        >
          <m.div
            style={{ scale: imgScale }}
            className="relative w-full h-full will-change-transform bg-[#EFE6D6]"
          >
            {HERO_PLATES.map((plate, i) => (
              <HeroMediaPlate
                key={plate.slug}
                plate={plate}
                isActive={plateIdx === i}
                isFirstPaint={!hasInteractedOrCycled}
                preloadMode={i === 0 || preloadSecondary || plateIdx === i ? "auto" : "metadata"}
                onReady={i === 0 ? handlePrimaryReady : undefined}
                onAdvance={advancePlate}
              />
            ))}

            <m.div
              style={{ opacity: scrimOpacity }}
              className="pointer-events-none absolute inset-0 z-10 ngi-hero-bottom-scrim"
            />
          </m.div>

          {/* Revealed Full-Bleed Caption */}
          <m.div
            style={{ opacity: overlayCaptionOpacity }}
            className={`absolute inset-x-0 bottom-0 z-20 ngi-container pb-10 md:pb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-[#FAF7F2] ${
              captionInteractive ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <AnimatePresence mode="wait">
              <m.div
                key={activePlate.slug}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.4, ease: EASING.ARCHITECTURAL }}
              >
                <div className="inline-flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#E4C991] mb-2.5">
                  <span className="inline-block w-5 h-px bg-[#E4C991]/80" aria-hidden="true" />
                  <span>Plate 0{plateIdx + 1} / 0{HERO_PLATES.length} &middot; {activePlate.location}</span>
                </div>
                <div
                  data-testid="hero-project-title"
                  style={{
                    fontFamily: '"Playfair Display", Georgia, serif',
                    textShadow: "0 1px 18px rgba(16, 16, 15, 0.28)",
                  }}
                  className="text-[1.95rem] sm:text-[2.65rem] md:text-[3.35rem] lg:text-[3.85rem] font-normal tracking-[-0.02em] leading-[1.01] text-[#FAF7F2]"
                >
                  {renderHeroProjectTitle(activePlate.title)}
                </div>
              </m.div>
            </AnimatePresence>
            <Link
              to={`/portfolio/${activePlate.slug}`}
              className="magnetic ngi-button-primary gap-3 w-fit border border-[#F7F4EF]/25"
            >
              <span>Inspect Project</span>
              <ArrowUpRight size={14} />
            </Link>
          </m.div>
        </m.div>

        {/* Top Sunlit Alabaster Typography */}
        <m.div
          style={{ y: headerY, opacity: headerOpacity }}
          className="relative z-20 w-full ngi-container pt-24 md:pt-24 lg:pt-28 text-center pointer-events-none"
        >
          <m.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASING.ARCHITECTURAL }}
            className="ngi-overline mb-2.5 md:mb-3.5 inline-flex items-center justify-center whitespace-nowrap !text-[9.5px] sm:!text-[11px] !tracking-[0.16em] sm:!tracking-[0.24em]"
          >
            <ArchitecturalRule immediate className="!w-6 sm:!w-10 !mr-2.5 sm:!mr-3.5 shrink-0" />
            <span>Interior Architecture &middot; Bengaluru</span>
          </m.div>

          <h1 className="font-serif text-[#241E18] text-[2rem] sm:text-[2.75rem] md:text-[3.5rem] lg:text-[4.25rem] font-light tracking-tight leading-[1.03] max-w-4xl mx-auto">
            Spaces shaped by{" "}
            <em className="text-[#7A5415] font-normal">light, stone,</em>{" "}
            and quiet restraint.
          </h1>

          {/* Mobile & Tablet quick actions so primary CTAs remain accessible above the fold */}
          <div className="mt-5 flex lg:hidden items-center justify-center gap-6 pointer-events-auto">
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline py-2 whitespace-nowrap"
            >
              <span>View Work</span>
              <ArrowUpRight size={12} />
            </Link>
            <Link
              to="/consultation"
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#241E18] ngi-link-underline py-2 whitespace-nowrap"
            >
              <span>Book Consultation</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </m.div>

        {/* Flanking Architectural Coordinates & Dark Gold Actions */}
        <div className="relative z-20 w-full ngi-container pb-10 md:pb-12 flex items-end justify-between pointer-events-none">
          <m.div
            style={{ x: leftCoordX, opacity: coordOpacity }}
            className="hidden lg:block text-left space-y-2.5 max-w-[205px] pointer-events-auto"
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6E604F]">
              12.97° N &middot; 77.59° E
            </div>
            <div className="h-px w-12 bg-[#8C713B]" />
            <p className="text-xs leading-relaxed text-[#5E4F3D]">
              Residences, workplaces &amp; hospitality across India.
            </p>
            <Link
              to="/portfolio"
              data-testid="hero-secondary-cta"
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline hover:text-[#241E18] pt-1 whitespace-nowrap"
            >
              <span>View Work</span>
              <ArrowUpRight size={12} />
            </Link>
          </m.div>

          <m.div
            style={{ x: rightCoordX, opacity: coordOpacity }}
            className="hidden lg:flex flex-col items-end text-right space-y-2 pointer-events-auto ml-auto"
          >
            <div className="flex items-center gap-1.5">
              {HERO_PLATES.map((pl, i) => (
                <button
                  key={`${pl.slug}-${i}`}
                  type="button"
                  onClick={() => {
                    setHasInteractedOrCycled(true);
                    setPlateIdx(i);
                  }}
                  aria-label={`Show plate ${i + 1}: ${pl.title}`}
                  className="py-3 px-0.5 flex items-center focus-visible:outline-none group"
                >
                  <span
                    className={`block h-[2px] transition-all duration-300 ${
                      plateIdx === i
                        ? "w-7 bg-[#7A5415]"
                        : "w-3.5 bg-[#D7C7AE] group-hover:bg-[#735929]"
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6E604F]">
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
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#735929] pt-1">
              Scroll to expand &darr;
            </div>
          </m.div>
        </div>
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
          {[0, 1, 2, 3].map((dup) => (
            <div key={dup} className="flex items-center shrink-0">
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
/* REUSABLE SELECTED WORK ITEM (CONSISTENT PLACARD ACROSS EDITORIAL SLOTS)    */
/* -------------------------------------------------------------------------- */
const SelectedWorkItem = memo(function SelectedWorkItem({
  project,
  index,
  variant = "portrait",
  className = "",
}) {
  if (!project) return null;

  const num = String(index + 1).padStart(2, "0");
  const href = `/portfolio/${project.slug}`;
  const meta = getLocalImageMeta(project.cover_image);
  const isWideConstrained = meta && meta.maxW <= 1024 && meta.w / meta.h >= 2.0;

  if (variant === "lead") {
    return (
      <div className={`mb-24 md:mb-32 ${className}`}>
        <Link
          to={href}
          className="group grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] min-[1200px]:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] items-center gap-6 lg:gap-8 min-[1200px]:gap-10 xl:gap-12"
          data-testid={`featured-project-${project.slug}`}
        >
          <div className="w-full min-w-0">
            <div className="border border-[#D7C7AE] bg-[#FFFFFF] p-2">
              <ArchitecturalMask
                className={`${isWideConstrained ? "aspect-[16/9]" : "aspect-[16/10]"} bg-[#EFE6D6] relative`}
              >
                {isWideConstrained ? (
                  <div className="ngi-image-zoom relative w-full h-full">
                    <ResponsivePicture
                      src={project.cover_image}
                      alt={`${project.title} — ${project.location}`}
                      sizes="(max-width: 768px) 100vw, 58vw"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <ParallaxImage
                    src={project.cover_image}
                    alt={`${project.title} — ${project.location}`}
                    sizes="(max-width: 768px) 100vw, 58vw"
                    className="w-full h-full"
                  />
                )}
              </ArchitecturalMask>
            </div>
          </div>

          <FadeIn
            delay={0.08}
            y={12}
            className="w-full min-w-0 bg-[#FFFFFF] p-6 lg:p-8 min-[1200px]:p-9 xl:p-10 border border-[#D7C7AE]"
          >
            <div className="ngi-page-label text-[#735929] break-words">
              {num} &middot; {project.category} &middot; {project.location}
            </div>
            <h3 className="mt-3 font-serif text-3xl md:text-[1.85rem] lg:text-4xl min-[1200px]:text-[2.5rem] xl:text-5xl font-light leading-[1.08] text-[#241E18] group-hover:text-[#7A5415] transition-colors break-words">
              {project.title}
            </h3>
            {project.overview && (
              <p className="mt-4 text-sm md:text-base text-[#5E4F3D] leading-relaxed break-words">
                {project.overview}
              </p>
            )}
            <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline">
              <span>Explore Project</span>
              <ArrowUpRight
                size={15}
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </div>
          </FadeIn>
        </Link>
      </div>
    );
  }

  const isLandscape = variant === "landscape";
  const aspectClass = isLandscape || isWideConstrained ? "aspect-[16/10]" : "aspect-[4/5]";

  return (
    <div className={className}>
      <Link
        to={href}
        className="group block"
        data-testid={`featured-project-${project.slug}`}
      >
        <div className="border border-[#D7C7AE] bg-[#FFFFFF] p-2">
          <ArchitecturalMask
            delay={isLandscape ? 0.1 : 0}
            className={`${aspectClass} bg-[#EFE6D6] relative`}
          >
            <div className="ngi-image-zoom relative w-full h-full">
              <ResponsivePicture
                src={project.cover_image}
                alt={`${project.title} — ${project.location}`}
                sizes="(max-width: 768px) 1200px, 48vw"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </ArchitecturalMask>
        </div>

        <FadeIn delay={isLandscape ? 0.12 : 0.06} className="mt-6 space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <span className="ngi-page-label text-[#735929]">
              {num} &middot; {project.category} &middot; {project.location}
            </span>
            <ArrowUpRight
              size={17}
              className="shrink-0 text-[#735929] group-hover:text-[#7A5415] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
            />
          </div>

          <h3 className="font-serif text-2xl md:text-3xl font-light leading-[1.12] text-[#241E18] group-hover:text-[#7A5415] transition-colors">
            {project.title}
          </h3>

          {project.overview && (
            <p className="text-sm text-[#5E4F3D] leading-relaxed max-w-[44ch]">
              {project.overview}
            </p>
          )}

          <div className="pt-1 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline">
            <span>Explore Project</span>
            <ArrowUpRight
              size={13}
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        </FadeIn>
      </Link>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* CURATED EXHIBITION OF SELECTED WORKS                                       */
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
            View all work &rarr;
          </Link>
        </FadeIn>

        <SelectedWorkItem project={first} index={0} variant="lead" />

        {third ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-y-16 md:gap-x-12 items-start">
            <SelectedWorkItem
              project={second}
              index={1}
              variant="portrait"
              className="md:col-span-5"
            />
            <SelectedWorkItem
              project={third}
              index={2}
              variant="landscape"
              className="md:col-span-6 md:col-start-7 md:mt-20 lg:mt-24"
            />
          </div>
        ) : (
          second && (
            <SelectedWorkItem
              project={second}
              index={1}
              variant="lead"
              className="mb-0 md:mb-0"
            />
          )
        )}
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
              <RevealText text="Four core disciplines, one studio." />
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
          <div className="lg:col-span-7 divide-y divide-[#D7C7AE] border-y border-[#D7C7AE]">
            {ATELIER_DISCIPLINES.map((item, idx) => {
              const isActive = hovered === idx;
              return (
                <Link
                  key={item.slug}
                  to={`/services/${item.slug}`}
                  onMouseEnter={() => setHovered(idx)}
                  onFocus={() => setHovered(idx)}
                  className={`group py-7 md:py-8 flex items-center justify-between gap-6 transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-90 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-baseline gap-6 md:gap-8 transition-transform duration-500 ease-out group-hover:translate-x-2">
                    <span
                      className={`font-serif text-xl font-medium shrink-0 transition-colors ${
                        isActive ? "text-[#7A5415]" : "text-[#735929]"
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
                      isActive ? "text-[#7A5415]" : "text-[#735929]"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="hidden lg:block lg:col-span-5">
            <div className="border border-[#D7C7AE] bg-[#FFFFFF] p-2">
              <div className="aspect-[4/3] relative overflow-hidden bg-[#EFE6D6]">
                <AnimatePresence mode="wait">
                  <m.div
                    key={active.slug}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.35, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.2 }}
                    transition={{ duration: 0.38, ease: EASING.ARCHITECTURAL }}
                    className="absolute inset-0 w-full h-full"
                  >
                    <ResponsivePicture
                      src={active.image}
                      alt={active.title}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </m.div>
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#10100F]/80 via-[#10100F]/25 to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 flex items-baseline justify-between gap-4 text-white">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E4C991]">
                    {active.code} &middot; Discipline
                  </span>
                  <span className="font-serif text-xl font-light text-right">{active.title}</span>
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
  const tabRefs = useRef([]);
  const prefersReducedMotion = useReducedMotion();
  const active = MATERIAL_STUDIES[selected];

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIdx = (idx + 1) % MATERIAL_STUDIES.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + MATERIAL_STUDIES.length) % MATERIAL_STUDIES.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = MATERIAL_STUDIES.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      setSelected(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section className="bg-[#FFFFFF] border-b border-[#D7C7AE]" data-testid="home-materials">
      <div className="ngi-container py-20 md:py-28 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div
          id={`material-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`material-tab-${active.id}`}
          className="lg:col-span-6 order-2 lg:order-1"
        >
          <div className="border border-[#D7C7AE] bg-[#FFFFFF] p-2">
            <ArchitecturalMask className="bg-[#EFE6D6]">
              <div className="relative aspect-[5/4] overflow-hidden">
                <AnimatePresence mode="wait">
                  <m.div
                    key={active.id}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.35, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.25 }}
                    transition={{ duration: 0.4, ease: EASING.ARCHITECTURAL }}
                    className="absolute inset-0 w-full h-full"
                  >
                    <ResponsivePicture
                      src={active.image}
                      alt={active.name}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="w-full h-full object-cover transition-[filter] duration-500"
                      style={{
                        filter:
                          lightMode === "evening"
                            ? "brightness(0.76) sepia(0.24) contrast(1.06) saturate(1.12)"
                            : "brightness(1.02) contrast(1.0)",
                      }}
                      loading="lazy"
                    />
                  </m.div>
                </AnimatePresence>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                  style={{
                    opacity: lightMode === "evening" ? 0.3 : 0,
                    background: "radial-gradient(circle at 65% 35%, rgba(200,164,106,0.65), rgba(16,16,15,0.75))",
                    mixBlendMode: "multiply",
                  }}
                />

                <div className="absolute top-4 right-4 z-10 flex items-center bg-[#FCFBF8]/95 border border-[#D7C7AE] backdrop-blur-sm rounded-[2px] p-1">
                  <button
                    type="button"
                    onClick={() => setLightMode("daylight")}
                    aria-pressed={lightMode === "daylight"}
                    data-testid="light-toggle-daylight"
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors rounded-[2px] ${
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
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors rounded-[2px] ${
                      lightMode === "evening" ? "bg-[#C8A46A] text-[#10100F]" : "text-[#5E4F3D] hover:text-[#241E18]"
                    }`}
                  >
                    <Moon size={12} />
                    <span>2700K Lamp</span>
                  </button>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-[#10100F]/82 via-[#10100F]/25 to-transparent pointer-events-none" />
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
                  id={`material-tab-${mat.id}`}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`material-panel-${mat.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setSelected(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  data-testid={`material-tab-${mat.id}`}
                  className={`w-full text-left py-4 transition-colors duration-300 flex items-start justify-between gap-4 ${
                    isSelected ? "text-[#241E18]" : "text-[#6E604F] hover:text-[#241E18]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className={`font-serif text-lg font-medium ${isSelected ? "text-[#7A5415]" : "text-[#735929]"}`}>
                        {mat.code}
                      </span>
                      <span className="font-serif text-xl md:text-2xl font-light">{mat.name}</span>
                    </div>
                    {isSelected && (
                      <m.p
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24 }}
                        className="mt-2 text-sm text-[#5E4F3D] leading-relaxed max-w-lg"
                      >
                        {mat.note}
                      </m.p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-[0.18em] shrink-0 pt-1 ${
                      isSelected ? "text-[#7A5415]" : "text-[#735929]"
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
/* CLIENT VOICE STAGE + STATEMENT CONTACT INVITATION                          */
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
          <div className="ngi-overline inline-flex items-center whitespace-nowrap !text-[10px] sm:!text-[11px] !tracking-[0.18em] sm:!tracking-[0.24em]">
            <ArchitecturalRule className="!w-6 sm:!w-10 !mr-2.5 sm:!mr-3.5 shrink-0" />
            <span>In Their Words &middot; 0{idx + 1} / 0{CLIENT_VOICES.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous client quote"
              className="w-11 h-11 border border-[#D7C7AE] bg-[#FFFFFF] hover:border-[#7A5415] hover:text-[#7A5415] flex items-center justify-center rounded-[2px] transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next client quote"
              className="w-11 h-11 border border-[#D7C7AE] bg-[#FFFFFF] hover:border-[#7A5415] hover:text-[#7A5415] flex items-center justify-center rounded-[2px] transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <m.div
            key={current.slug}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: EASING.ARCHITECTURAL }}
          >
            <blockquote className="font-serif text-3xl sm:text-4xl md:text-5xl font-light leading-[1.18] text-[#241E18]">
              “{current.quote}”
            </blockquote>
            <div className="mt-8 pt-6 border-t border-[#D7C7AE] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#241E18]">{current.author}</div>
                <div className="text-xs text-[#5E4F3D] mt-0.5">{current.context}</div>
              </div>
              <Link
                to={`/portfolio/${current.slug}`}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] ngi-link-underline hover:text-[#241E18]"
              >
                <span>View project</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </m.div>
        </AnimatePresence>
      </div>
    </section>
  );
});

const ContactInvitation = memo(function ContactInvitation() {
  return (
    <section className="bg-[#FFFFFF] py-20 md:py-28 lg:py-32" data-testid="home-cta">
      <div className="ngi-container">
        <div className="border-t border-[#D7C7AE] pt-14 md:pt-20 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <FadeIn className="max-w-2xl">
            <div className="ngi-overline mb-5">
              <ArchitecturalRule />Enquiries
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light leading-[1.06] tracking-tight text-[#241E18]">
              <RevealText text="Have a residence or commercial space in mind?" />
            </h2>
            <p className="mt-5 ngi-page-body max-w-lg">
              Schedule a ninety-minute consultation at our Bengaluru studio or begin with a brief project note.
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

function DeferredBlueprintSection() {
  const hostRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return undefined;
    }
    const el = hostRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "900px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div ref={hostRef}>
      {shouldLoad ? (
        <Suspense fallback={<div className="min-h-[900px] bg-[#F5EFE6] border-y border-[#D7C7AE]" aria-hidden="true" />}>
          <BlueprintToReality />
        </Suspense>
      ) : (
        <div className="min-h-[900px] bg-[#F5EFE6] border-y border-[#D7C7AE]" aria-hidden="true" />
      )}
    </div>
  );
}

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
      <DeferredBlueprintSection />
      <MaterialsLightStudy />
      <ClientVoiceStage />
      <ContactInvitation />
    </div>
  );
}
