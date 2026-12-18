import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { getProjectPhotographs } from "@/data/workMedia";
import { EASING } from "@/lib/animationConfig";
import PageMeta from "@/components/site/PageMeta";
import ResponsivePicture from "@/components/site/ResponsiveImage";

/**
 * Scroll-scrubbed expanding edge-to-edge architectural photograph.
 */
function ExpandingGalleryPlate({ photo }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });

  const clipPath = useTransform(
    scrollYProgress,
    [0.05, 0.92],
    prefersReducedMotion
      ? ["inset(0% 0% 0% 0%)", "inset(0% 0% 0% 0%)"]
      : ["inset(0% 10% 0% 10%)", "inset(0% 0% 0% 0%)"],
  );
  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1.07, 1],
  );

  return (
    <section ref={ref} className="w-full py-10 sm:py-16 md:py-24">
      <motion.div
        style={{ clipPath }}
        className="w-full overflow-hidden bg-[#DDD5C6] will-change-[clip-path]"
      >
        <motion.div
          style={{ scale }}
          className="aspect-[4/3] sm:aspect-[16/10] md:aspect-[18/9] w-full will-change-transform"
        >
          <ResponsivePicture
            src={photo.src}
            alt={photo.alt}
            sizes="100vw"
            width={2000}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </motion.div>
      </motion.div>
    </section>
  );
}

/**
 * Asymmetric portrait architectural frame surrounded by warm ivory whitespace.
 */
function AsymmetricPortraitPlate({ photo }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [20, -20],
  );

  return (
    <section ref={ref} className="ngi-container py-10 sm:py-16 md:py-24">
      <div className="grid grid-cols-1 md:grid-cols-12">
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.06 }}
          transition={{ duration: 0.9, ease: EASING.ARCHITECTURAL }}
          className="md:col-span-7 md:col-start-2"
        >
          <div className="aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-[#DDD5C6]">
            <motion.div
              style={{ y, scale: 1.07 }}
              className="w-full h-full will-change-transform"
            >
              <ResponsivePicture
                src={photo.src}
                alt={photo.alt}
                sizes="(max-width: 768px) 100vw, 58vw"
                width={1400}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/**
 * Asymmetric offset landscape architectural photograph.
 */
function AsymmetricLandscapePlate({ photo }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-18, 18],
  );

  return (
    <section ref={ref} className="ngi-container py-10 sm:py-16 md:py-24">
      <div className="grid grid-cols-1 md:grid-cols-12">
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 0.35, clipPath: "inset(8% 0% 0% 0%)" }
          }
          whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
          viewport={{ once: true, amount: 0.06 }}
          transition={{ duration: 1.0, ease: EASING.ARCHITECTURAL }}
          className="md:col-span-8 md:col-start-5"
        >
          <div className="aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-[#DDD5C6]">
            <motion.div
              style={{ y, scale: 1.07 }}
              className="w-full h-full will-change-transform"
            >
              <ResponsivePicture
                src={photo.src}
                alt={photo.alt}
                sizes="(max-width: 768px) 100vw, 66vw"
                width={1600}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/**
 * Full-viewport stillness plate for uninterrupted visual immersion.
 */
function FullViewportPlate({ photo }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const scale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    prefersReducedMotion ? [1, 1, 1] : [1.06, 1, 1.03],
  );

  return (
    <section ref={ref} className="w-full py-10 sm:py-16 md:py-24">
      <div className="h-[68svh] sm:h-[82svh] md:h-[94svh] w-full overflow-hidden bg-[#DDD5C6]">
        <motion.div style={{ scale }} className="w-full h-full will-change-transform">
          <ResponsivePicture
            src={photo.src}
            alt={photo.alt}
            sizes="100vw"
            width={2000}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </motion.div>
      </div>
    </section>
  );
}

const SEQUENCE_COMPOSITIONS = [
  ExpandingGalleryPlate,
  AsymmetricPortraitPlate,
  AsymmetricLandscapePlate,
  FullViewportPlate,
];

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const basePath = location.pathname.startsWith("/work") ? "/work" : "/portfolio";

  const fallbackMatch = FALLBACK_PROJECTS.find((p) => p.slug === slug) || null;
  const [project, setProject] = useState(fallbackMatch);
  const [all, setAll] = useState(FALLBACK_PROJECTS);
  const [status, setStatus] = useState(fallbackMatch ? "ready" : "loading");

  const openerRef = useRef(null);
  const { scrollYProgress: openerProgress } = useScroll({
    target: openerRef,
    offset: ["start start", "end start"],
  });
  const openerScale = useTransform(
    openerProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1, 1.06],
  );
  const openerY = useTransform(
    openerProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 48],
  );
  const cueOpacity = useTransform(
    openerProgress,
    [0, 0.25],
    prefersReducedMotion ? [1, 1] : [1, 0],
  );
  const sequenceRef = useRef(null);

  const scrollToSequence = () => {
    const el = sequenceRef.current;
    if (!el) return;
    if (window.__ngiLenis) {
      window.__ngiLenis.scrollTo(el, { duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    }
  };

  useEffect(() => {
    let active = true;
    const localMatch = FALLBACK_PROJECTS.find((p) => p.slug === slug) || null;
    setProject(localMatch);
    setStatus(localMatch ? "ready" : "loading");

    api
      .get(`/projects/${slug}`)
      .then(({ data }) => {
        if (active && data) {
          setProject(data);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active && !localMatch) {
          setStatus("not-found");
        }
      });

    api
      .get("/projects")
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setAll(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [slug]);

  const photographs = useMemo(() => getProjectPhotographs(project), [project]);

  if (status === "loading") {
    return (
      <div
        className="min-h-screen bg-[#E8E2D5] flex items-center justify-center px-6"
        data-testid="project-loading"
      >
        <PageMeta title="Loading Project" />
        <div className="h-px w-12 bg-[#8C713B]" />
      </div>
    );
  }

  if (status === "not-found" || !project) {
    return (
      <div
        className="ngi-container pt-40 pb-28 min-h-[75vh] bg-[#E8E2D5]"
        data-testid="project-not-found"
      >
        <PageMeta title="Project Not Found" />
        <h1 className="font-serif text-4xl sm:text-5xl font-light text-[#10100F]">
          Project not found.
        </h1>
        <div className="mt-10">
          <Link
            to={basePath}
            className="inline-flex items-center gap-2 py-2.5 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.22em] text-[#735929] ngi-link-underline hover:text-[#10100F]"
          >
            <ArrowLeft size={14} className="text-[#8C713B]" />
            <span>Back to Work</span>
          </Link>
        </div>
      </div>
    );
  }

  const openingPhoto = photographs[0];
  const sequencePhotos = photographs.slice(1);
  const idx = all.findIndex((p) => p.slug === project.slug);
  const next = all.length > 1 ? all[(idx >= 0 ? idx + 1 : 0) % all.length] : null;

  return (
    <div
      data-testid="project-detail-page"
      className="bg-[#E8E2D5] text-[#10100F] overflow-x-clip"
    >
      <PageMeta title={project.title} description={project.overview} />
      <h1 className="sr-only">{project.title}</h1>

      {/* 1. Full-Screen Architectural Opening Photograph (Zero Overlaid Text) */}
      {openingPhoto && (
        <section
          ref={openerRef}
          className="relative h-[100svh] min-h-[540px] w-full overflow-hidden bg-[#10100F]"
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { clipPath: "inset(3% 1.5% 0% 1.5%)", opacity: 0.45 }
            }
            animate={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
            transition={{ duration: 1.2, ease: EASING.ARCHITECTURAL }}
            className="absolute inset-0 will-change-[clip-path,opacity]"
          >
            <motion.div
              style={{ scale: openerScale, y: openerY }}
              initial={prefersReducedMotion ? { scale: 1 } : { scale: 1.06 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.45, ease: EASING.ARCHITECTURAL }}
              className="w-full h-full will-change-transform"
            >
              <ResponsivePicture
                src={openingPhoto.src}
                alt={openingPhoto.alt}
                sizes="100vw"
                width={2000}
                className="w-full h-full object-cover"
                fetchPriority="high"
                loading="eager"
              />
            </motion.div>
          </motion.div>

          {/* Subtle top-edge scrim strictly for transparent navbar legibility at y=0 */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#10100F]/45 to-transparent" />

          {/* Minimal text-free downward scroll indicator */}
          <motion.div
            style={{ opacity: cueOpacity }}
            className="pointer-events-none absolute bottom-5 inset-x-0 z-10 flex justify-center"
          >
            <button
              type="button"
              onClick={scrollToSequence}
              aria-label="Scroll to project photographs"
              className="pointer-events-auto w-11 h-11 flex items-center justify-center text-[#FCFBF8]/85 hover:text-[#E4C991] transition-colors duration-300 focus-visible:outline-none"
            >
              <svg width="14" height="26" viewBox="0 0 14 26" fill="none" aria-hidden="true">
                <line x1="7" y1="0" x2="7" y2="24" stroke="currentColor" strokeWidth="1" />
                <polyline points="2,19 7,24.5 12,19" stroke="currentColor" strokeWidth="1" fill="none" />
              </svg>
            </button>
          </motion.div>
        </section>
      )}

      {/* 2. Uninterrupted Image-Only Scrolling Sequence */}
      <div ref={sequenceRef} className="pt-8 sm:pt-14 md:pt-20 pb-8 md:pb-16">
        {sequencePhotos.map((photo, index) => {
          const PlateComponent =
            SEQUENCE_COMPOSITIONS[index % SEQUENCE_COMPOSITIONS.length];
          return <PlateComponent key={`${photo.src}-${index}`} photo={photo} />;
        })}
      </div>

      {/* 3. Minimal Architectural Return & Next Project Handoff */}
      <nav
        aria-label="Project gallery navigation"
        data-testid="project-next-nav"
        className="ngi-container py-16 md:py-24 border-t border-[#10100F]/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6"
      >
        <Link
          to={basePath}
          data-testid="back-to-work-link"
          className="group inline-flex items-center gap-3 py-3 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.24em] text-[#10100F] hover:text-[#735929] transition-colors"
        >
          <ArrowLeft
            size={14}
            className="text-[#8C713B] transition-transform duration-300 group-hover:-translate-x-1"
          />
          <span>Back to Work</span>
        </Link>

        {next && next.slug !== project.slug && (
          <Link
            to={`${basePath}/${next.slug}`}
            className="group inline-flex items-center gap-3 py-3 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.24em] text-[#735929] hover:text-[#10100F] transition-colors"
          >
            <span>Next — {next.title}</span>
            <ArrowRight
              size={14}
              className="text-[#8C713B] transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        )}
      </nav>
    </div>
  );
}
