import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, X, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { optimizeImageUrl } from "@/lib/utils";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

function getGalleryPlateLayout(index, total) {
  if (total === 1) {
    return {
      colClass: "md:col-span-10 md:col-start-2",
      aspectClass: "aspect-[16/10]",
      width: 1600,
    };
  }
  if (total === 2) {
    return index === 0
      ? {
          colClass: "md:col-span-7 md:col-start-1",
          aspectClass: "aspect-[16/10]",
          width: 1400,
        }
      : {
          colClass: "md:col-span-4 md:col-start-9 md:mt-20 lg:mt-28",
          aspectClass: "aspect-[4/5]",
          width: 1100,
        };
  }

  const slot = index % 3;
  if (slot === 0) {
    return {
      colClass: "md:col-span-5 md:col-start-1",
      aspectClass: "aspect-[4/5]",
      width: 1200,
    };
  }
  if (slot === 1) {
    return {
      colClass: "md:col-span-6 md:col-start-7 md:mt-20 lg:mt-28",
      aspectClass: "aspect-[16/10]",
      width: 1300,
    };
  }
  return {
    colClass: "md:col-span-10 md:col-start-2",
    aspectClass: "aspect-[16/9]",
    width: 1600,
  };
}

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const basePath = location.pathname.startsWith("/work") ? "/work" : "/portfolio";

  const fallbackMatch = FALLBACK_PROJECTS.find((p) => p.slug === slug) || null;
  const [project, setProject] = useState(fallbackMatch);
  const [all, setAll] = useState(FALLBACK_PROJECTS);
  const [status, setStatus] = useState(fallbackMatch ? "ready" : "loading");
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroScale = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [1, 1] : [1, 1.08]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);

  useEffect(() => {
    setLightboxIdx(null);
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

  const gallerySlides = useMemo(() => {
    if (!project) return [];
    const list = [project.cover_image, ...(project.gallery || [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [project]);

  const closeLightbox = useCallback(() => setLightboxIdx(null), []);
  const prevSlide = useCallback(
    () => setLightboxIdx((i) => (i === null ? null : (i - 1 + gallerySlides.length) % gallerySlides.length)),
    [gallerySlides.length],
  );
  const nextSlide = useCallback(
    () => setLightboxIdx((i) => (i === null ? null : (i + 1) % gallerySlides.length)),
    [gallerySlides.length],
  );

  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, closeLightbox, prevSlide, nextSlide]);

  if (status === "loading") {
    return (
      <div className="ngi-container pt-40 pb-24 min-h-[60vh] bg-[#FCFBF8]" data-testid="project-loading">
        <PageMeta title="Loading Project" />
        <p className="font-serif text-2xl font-light text-[#5E4F3D]">Loading project…</p>
      </div>
    );
  }

  if (status === "not-found" || !project) {
    return (
      <div className="ngi-container pt-40 pb-28 min-h-[70vh] bg-[#FCFBF8]" data-testid="project-not-found">
        <PageMeta title="Project Not Found" />
        <div className="ngi-overline mb-4">
          <ArchitecturalRule immediate />404
        </div>
        <h1 className="ngi-page-title max-w-none">Project not found.</h1>
        <p className="mt-6 ngi-page-body max-w-lg">
          This project could not be located. Explore our completed works across India instead.
        </p>
        <div className="mt-10 flex flex-wrap gap-6 items-center">
          <Link to={basePath} className="ngi-button-primary">
            &larr; All Work
          </Link>
          <Link to="/consultation" className="ngi-link-underline text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5415]">
            Book Consultation
          </Link>
        </div>
      </div>
    );
  }

  const idx = all.findIndex((p) => p.slug === project.slug);
  const next = all.length > 1 ? all[(idx >= 0 ? idx + 1 : 0) % all.length] : null;
  const remainingGallery = project.gallery?.slice(1) || [];

  const facts = [
    { label: "Location", value: project.location },
    { label: "Scale", value: project.area },
    { label: "Completed", value: project.year },
    { label: "Duration", value: project.duration },
  ].filter((f) => Boolean(f.value));

  return (
    <div data-testid="project-detail-page" className="bg-[#FCFBF8]">
      <PageMeta title={project.title} description={project.overview} />

      {/* Full-Bleed Architectural Hero */}
      <section ref={heroRef} className="relative h-[82svh] md:h-[88svh] min-h-[520px] overflow-hidden bg-[#241E18]">
        <motion.div
          style={{ scale: heroScale, opacity: heroOpacity }}
          initial={prefersReducedMotion ? { opacity: 1 } : { scale: 1.06, opacity: 0.75 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.15, ease: EASING.ARCHITECTURAL }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src={optimizeImageUrl(project.cover_image, 1920, 84)}
            alt={`${project.title} — ${project.location}`}
            className="w-full h-full object-cover"
            fetchPriority="high"
            loading="eager"
            decoding="async"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#241E18]/45 to-transparent" />
          <div className="pointer-events-none absolute inset-0 ngi-hero-bottom-scrim" />
        </motion.div>

        <div className="relative h-full ngi-container flex flex-col justify-between pb-12 md:pb-20 text-[#F7F4EF] pt-28">
          <div>
            <Link
              to={basePath}
              className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase text-[#F7F4EF]/85 hover:text-[#E4C991] transition-colors"
            >
              &larr; Work
            </Link>
          </div>

          <div>
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASING.ARCHITECTURAL }}
              className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#F7F4EF]/85 mb-4"
            >
              {project.category} &middot; {project.year}
            </motion.div>
            <h1 className="font-serif text-[#F7F4EF] text-4xl sm:text-5xl md:text-7xl lg:text-[5rem] font-light tracking-tight leading-[1.02] max-w-5xl">
              <RevealText text={project.title} immediate delay={0.1} />
            </h1>
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.3, ease: EASING.ARCHITECTURAL }}
              className="mt-4 text-[#F7F4EF]/85 text-xs sm:text-sm tracking-[0.18em] uppercase"
            >
              {project.location}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Minimal Monograph Facts & Overview */}
      <section className="ngi-container py-20 md:py-28 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <FadeIn className="lg:col-span-4 space-y-6">
            <dl className="divide-y divide-[#D7C7AE]/75 border-y border-[#D7C7AE]/75">
              {facts.map((item) => (
                <div key={item.label} className="py-3.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6E604F]">
                    {item.label}
                  </dt>
                  <dd className="text-sm text-[#241E18] text-right">{item.value}</dd>
                </div>
              ))}
            </dl>

            {project.materials?.length > 0 && (
              <div className="pt-2" data-testid="project-materials">
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6E604F] mb-3">
                  Materials
                </div>
                <p className="text-sm leading-[1.8] text-[#5E4F3D]">
                  {project.materials.join(" · ")}
                </p>
              </div>
            )}
          </FadeIn>

          <FadeIn delay={0.08} className="lg:col-span-7 lg:col-start-6">
            <div data-testid="project-overview">
              <div className="ngi-overline mb-5">
                <ArchitecturalRule />Overview
              </div>
              <p className="font-serif text-2xl sm:text-3xl md:text-[2.15rem] font-light leading-[1.38] text-[#241E18]">
                {project.overview}
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Sequence 01 — Expansive Primary Interior Plate */}
      {project.gallery?.[0] && (
        <section className="ngi-container">
          <ArchitecturalMask className="aspect-[16/9] md:aspect-[19/10] bg-[#EFE6D6] relative group overflow-hidden">
            <button
              type="button"
              onClick={() => setLightboxIdx(gallerySlides.indexOf(project.gallery[0]))}
              className="relative w-full h-full block text-left focus-visible:outline-none"
              aria-label={`Inspect ${project.title} plate 02 fullscreen`}
            >
              <img
                src={optimizeImageUrl(project.gallery[0], 1800, 84)}
                alt={`${project.title} — primary interior view`}
                className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.025]"
                loading="lazy"
                decoding="async"
              />
            </button>
          </ArchitecturalMask>
          <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#6E604F]">
            <span>Plate 02</span>
            <button
              type="button"
              onClick={() => setLightboxIdx(gallerySlides.indexOf(project.gallery[0]))}
              className="hover:text-[#7A5415] transition-colors"
            >
              View Fullscreen
            </button>
          </div>
        </section>
      )}

      {/* Editorial Context & Design Approach */}
      {(project.challenge || project.concept) && (
        <section className="ngi-container py-20 md:py-28 lg:py-32">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 border-t border-[#D7C7AE]/75 pt-12 md:pt-16">
            {project.challenge && (
              <FadeIn className="md:col-span-5">
                <div data-testid="project-challenge">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7438] mb-4">
                    Context
                  </div>
                  <p className="ngi-page-body">{project.challenge}</p>
                </div>
              </FadeIn>
            )}

            {project.concept && (
              <FadeIn delay={0.08} className="md:col-span-6 md:col-start-7">
                <div data-testid="project-concept">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7438] mb-4">
                    Design Approach
                  </div>
                  <p className="ngi-page-body">{project.concept}</p>
                </div>
              </FadeIn>
            )}
          </div>
        </section>
      )}

      {/* Sequence 02+ — Asymmetric Editorial Photography Gallery */}
      {remainingGallery.length > 0 && (
        <section className="ngi-container pb-20 md:pb-32">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-y-16 md:gap-y-28 md:gap-x-10 items-start">
            {remainingGallery.map((src, i) => {
              const slideIdx = gallerySlides.indexOf(src);
              const plateNumber = String(i + 3).padStart(2, "0");
              const { colClass, aspectClass, width } = getGalleryPlateLayout(
                i,
                remainingGallery.length,
              );

              return (
                <div key={`${src}-${i}`} className={colClass}>
                  <ArchitecturalMask
                    delay={(i % 3) * 0.06}
                    className={`${aspectClass} bg-[#EFE6D6] relative group overflow-hidden`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(slideIdx >= 0 ? slideIdx : 0)}
                      aria-label={`Inspect ${project.title} plate ${plateNumber}`}
                      className="relative w-full h-full block text-left focus-visible:outline-none"
                    >
                      <img
                        src={optimizeImageUrl(src, width, 84)}
                        alt={`${project.title} — architectural view ${plateNumber}`}
                        className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.025]"
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  </ArchitecturalMask>
                  <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#6E604F]">
                    <span>Plate {plateNumber}</span>
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(slideIdx >= 0 ? slideIdx : 0)}
                      className="hover:text-[#7A5415] transition-colors"
                    >
                      View Fullscreen
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Understated Execution Timeline */}
      {project.timeline_phases?.length > 0 && (
        <section className="ngi-container pb-20 md:pb-28" data-testid="project-timeline">
          <FadeIn className="border-t border-[#D7C7AE]/75 pt-12 md:pt-16">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 mb-10">
              <div className="ngi-overline">
                <ArchitecturalRule />Execution Schedule
              </div>
              {project.duration && (
                <div className="text-[11px] uppercase tracking-[0.2em] text-[#6E604F]">
                  Total Duration · {project.duration}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8">
              {project.timeline_phases.map((ph, i) => (
                <div key={ph.phase} className="border-t border-[#D7C7AE]/60 pt-4">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#9A7438]">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3 className="font-serif text-xl md:text-2xl font-light mt-2 text-[#241E18]">
                    {ph.phase}
                  </h3>
                  <div className="text-xs text-[#5E4F3D] mt-1">{ph.duration}</div>
                </div>
              ))}
            </div>
          </FadeIn>
        </section>
      )}

      {/* Minimal Client Reflection */}
      {project.testimonial_quote && (
        <section className="ngi-container pb-20 md:pb-28" data-testid="project-testimonial">
          <FadeIn className="border-t border-[#D7C7AE]/75 pt-14 md:pt-20 max-w-4xl">
            <blockquote className="font-serif text-3xl md:text-5xl font-light leading-[1.22] text-[#241E18]">
              “{project.testimonial_quote}”
            </blockquote>
            {project.testimonial_author && (
              <div className="mt-7 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#9A7438]">
                &mdash; {project.testimonial_author}
              </div>
            )}
          </FadeIn>
        </section>
      )}

      {/* Next Project Monograph Spread */}
      {next && next.slug !== project.slug && (
        <section className="ngi-container pb-16 md:pb-24" data-testid="project-next-nav">
          <Link
            to={`${basePath}/${next.slug}`}
            className="group grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center border-t border-[#D7C7AE]/80 pt-14 md:pt-20 focus-visible:outline-none"
          >
            <div className="md:col-span-6">
              <div className="ngi-overline mb-4 text-[#9A7438]">
                <ArchitecturalRule />Next Project
              </div>
              <h3 className="font-serif text-3xl md:text-5xl font-light leading-[1.08] text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                {next.title}
              </h3>
              <div className="mt-3 text-[11px] uppercase tracking-[0.2em] text-[#6E604F]">
                {next.location}
                {next.year ? ` · ${next.year}` : ""}
              </div>
              <div className="mt-8 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline">
                <span>View Project</span>
                <ArrowUpRight
                  size={14}
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </div>
            </div>

            <div className="md:col-span-5 md:col-start-8">
              <div className="aspect-[16/10] bg-[#EFE6D6] overflow-hidden">
                <img
                  src={optimizeImageUrl(next.cover_image, 1100, 82)}
                  alt={`${next.title} — ${next.location}`}
                  className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Quiet Bottom Navigation */}
      <section className="ngi-container pb-24 md:pb-32 pt-4 flex flex-wrap items-center justify-between gap-6 border-t border-[#D7C7AE]/50">
        <Link
          to={basePath}
          className="ngi-link-underline text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5E4F3D] hover:text-[#241E18] py-2"
        >
          &larr; All Work
        </Link>
        <Link to="/consultation" className="magnetic ngi-button-primary gap-2">
          <span>Discuss a similar project</span>
          <ArrowUpRight size={15} />
        </Link>
      </section>

      {/* Interactive Full-Screen Architectural Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && gallerySlides[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${project.title} image gallery`}
            className="fixed inset-0 z-[110] bg-[#171717]/96 backdrop-blur-md flex flex-col justify-between p-5 md:p-10 text-white"
            onClick={closeLightbox}
          >
            <div className="flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A46A]">
                  {project.title}
                </div>
                <div className="text-xs text-white/65 mt-1">
                  {String(lightboxIdx + 1).padStart(2, "0")} / {String(gallerySlides.length).padStart(2, "0")}
                </div>
              </div>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close gallery"
                className="w-11 h-11 border border-white/20 flex items-center justify-center hover:border-[#C8A46A] hover:text-[#C8A46A] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative flex-1 flex items-center justify-center my-6 overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <AnimatePresence mode="wait">
                <motion.img
                  key={gallerySlides[lightboxIdx]}
                  src={optimizeImageUrl(gallerySlides[lightboxIdx], 1920, 86)}
                  alt={`${project.title} — plate ${lightboxIdx + 1}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.01 }}
                  transition={{ duration: 0.35, ease: EASING.ARCHITECTURAL }}
                  className="max-h-[76vh] max-w-full object-contain"
                />
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between gap-4" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={prevSlide}
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A46A] hover:text-[#C8A46A] transition-colors"
              >
                <ChevronLeft size={15} />
                <span className="hidden sm:inline">Previous</span>
              </button>

              <div className="flex items-center gap-2 overflow-x-auto max-w-[60vw] py-1">
                {gallerySlides.map((slideSrc, sIdx) => (
                  <button
                    key={slideSrc}
                    type="button"
                    onClick={() => setLightboxIdx(sIdx)}
                    aria-label={`View plate ${sIdx + 1}`}
                    className={`w-12 h-9 shrink-0 overflow-hidden border transition-all ${
                      sIdx === lightboxIdx ? "border-[#C8A46A] opacity-100" : "border-white/15 opacity-45 hover:opacity-80"
                    }`}
                  >
                    <img
                      src={optimizeImageUrl(slideSrc, 200, 70)}
                      alt={`${project.title} thumbnail ${sIdx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={nextSlide}
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A46A] hover:text-[#C8A46A] transition-colors"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
