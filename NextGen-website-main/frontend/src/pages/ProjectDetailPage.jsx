import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Quote, X, ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { api } from "@/lib/api";
import { optimizeImageUrl } from "@/lib/utils";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText, StaggerGrid, StaggerItem } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const fallbackMatch = FALLBACK_PROJECTS.find((p) => p.slug === slug) || null;
  const [project, setProject] = useState(fallbackMatch);
  const [all, setAll] = useState(FALLBACK_PROJECTS);
  const [status, setStatus] = useState(fallbackMatch ? "ready" : "loading");
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroScale = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [1, 1] : [1, 1.12]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.2]);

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
      <div className="ngi-container pt-40 pb-24 min-h-[60vh]" data-testid="project-loading">
        <PageMeta title="Loading Project" />
        <p className="text-[#5E4F3D]">Loading project case study…</p>
      </div>
    );
  }

  if (status === "not-found" || !project) {
    return (
      <div className="ngi-container pt-40 pb-28 min-h-[70vh]" data-testid="project-not-found">
        <PageMeta title="Project Not Found" />
        <div className="ngi-overline mb-4">
          <ArchitecturalRule immediate />404
        </div>
        <h1 className="ngi-page-title max-w-none">Project not found.</h1>
        <p className="mt-6 ngi-page-body max-w-lg">
          This case study could not be located. Explore our completed works across India instead.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link to="/portfolio" className="ngi-button-primary">
            &larr; All projects
          </Link>
          <Link to="/consultation" className="ngi-button-secondary">
            Book Consultation
          </Link>
        </div>
      </div>
    );
  }

  const idx = all.findIndex((p) => p.slug === project.slug);
  const next = all.length > 1 ? all[(idx >= 0 ? idx + 1 : 0) % all.length] : null;

  return (
    <div data-testid="project-detail-page">
      <PageMeta title={project.title} description={project.overview} />

      <section ref={heroRef} className="relative h-[84vh] min-h-[540px] overflow-hidden bg-[#171717]">
        <motion.div
          style={{ scale: heroScale, opacity: heroOpacity }}
          initial={prefersReducedMotion ? { opacity: 1 } : { scale: 1.08, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: EASING.ARCHITECTURAL }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src={optimizeImageUrl(project.cover_image, 1920, 82)}
            alt={project.title}
            className="w-full h-full object-cover"
            fetchPriority="high"
            loading="eager"
            decoding="async"
          />
          <div className="pointer-events-none absolute inset-0 ngi-hero-bottom-scrim" />
        </motion.div>
        <div className="relative h-full ngi-container flex flex-col justify-between pb-12 md:pb-20 text-[#F7F4EF] pt-28">
          <div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase text-[#F7F4EF]/85 hover:text-[#E4C991] transition-colors"
            >
              &larr; Portfolio
            </Link>
          </div>
          <div>
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASING.ARCHITECTURAL }}
              className="ngi-overline text-[#F7F4EF]/90 mb-5"
            >
              <ArchitecturalRule immediate className="bg-[#E4C991]" />
              {project.category} &middot; {project.year}
            </motion.div>
            <h1 className="font-serif text-[#F7F4EF] text-4xl sm:text-5xl md:text-7xl lg:text-[5rem] font-light tracking-tight leading-[1.0] max-w-5xl">
              <RevealText text={project.title} immediate delay={0.12} />
            </h1>
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.35, ease: EASING.ARCHITECTURAL }}
              className="mt-5 text-[#F7F4EF]/90 text-sm tracking-[0.14em] uppercase"
            >
              {project.location}
            </motion.div>
          </div>
        </div>
      </section>

      <StaggerGrid className="ngi-container py-12 md:py-16 grid grid-cols-2 md:grid-cols-4 gap-8 border-b border-[#D7C7AE]" stagger={0.06}>
        {[
          { l: "Location", v: project.location },
          { l: "Area", v: project.area },
          { l: "Year", v: project.year },
          { l: "Duration", v: project.duration },
        ].map((it) => (
          <StaggerItem key={it.l}>
            <div className="ngi-page-label">{it.l}</div>
            <div className="font-serif text-2xl md:text-3xl mt-2 text-[#241E18]">{it.v}</div>
          </StaggerItem>
        ))}
      </StaggerGrid>

      <section data-testid="project-overview" className="ngi-section ngi-container grid grid-cols-1 md:grid-cols-12 gap-10">
        <FadeIn className="md:col-span-5">
          <div className="ngi-overline mb-4">
            <ArchitecturalRule />Overview
          </div>
          <h2 className="ngi-section-heading">A short note on the project.</h2>
        </FadeIn>
        <FadeIn className="md:col-span-6 md:col-start-7" delay={0.1}>
          <p className="ngi-page-body">{project.overview}</p>
        </FadeIn>
      </section>

      {project.gallery?.[0] && (
        <section className="ngi-container">
          <ArchitecturalMask className="aspect-[16/9] border border-[#D7C7AE] rounded-[2px] bg-[#EFE6D6] relative group">
            <button
              type="button"
              onClick={() => setLightboxIdx(gallerySlides.indexOf(project.gallery[0]))}
              className="ngi-image-zoom relative w-full h-full block text-left"
              aria-label={`Inspect ${project.title} primary view fullscreen`}
            >
              <img
                src={optimizeImageUrl(project.gallery[0], 1400, 82)}
                alt={`${project.title} — primary interior view`}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
              <span className="absolute bottom-4 right-4 bg-[#241E18]/85 text-white px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[2px]">
                <Expand size={13} />
                <span>Inspect Gallery</span>
              </span>
            </button>
          </ArchitecturalMask>
        </section>
      )}

      <section className="bg-[#EFE6D6]/75 border-y border-[#D7C7AE] mt-20 md:mt-28" data-testid="project-challenge">
        <div className="ngi-container ngi-section grid grid-cols-1 md:grid-cols-12 gap-10">
          <FadeIn className="md:col-span-5">
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />The Challenge
            </div>
            <h2 className="ngi-section-heading">What we set out to solve.</h2>
          </FadeIn>
          <FadeIn className="md:col-span-6 md:col-start-7" delay={0.1}>
            <p className="ngi-page-body">{project.challenge}</p>
          </FadeIn>
        </div>
      </section>

      <section data-testid="project-concept" className="ngi-section ngi-container grid grid-cols-1 md:grid-cols-12 gap-10">
        <FadeIn className="md:col-span-5">
          <div className="ngi-overline mb-4">
            <ArchitecturalRule />Design Concept
          </div>
          <h2 className="ngi-section-heading">The one idea behind it all.</h2>
        </FadeIn>
        <FadeIn className="md:col-span-6 md:col-start-7" delay={0.1}>
          <p className="ngi-page-body">{project.concept}</p>
          {project.materials?.length > 0 && (
            <div className="mt-10 border-t border-[#D7C7AE] pt-8" data-testid="project-materials">
              <div className="ngi-overline mb-5">
                <ArchitecturalRule />Material Palette
              </div>
              <StaggerGrid className="flex flex-wrap gap-3 text-sm" stagger={0.05}>
                {project.materials.map((m) => (
                  <StaggerItem key={m}>
                    <span className="inline-block text-[#241E18] border border-[#D7C7AE] bg-white px-4 py-2 rounded-[2px]">
                      {m}
                    </span>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>
          )}
        </FadeIn>
      </section>

      {project.gallery?.length > 1 && (
        <section className="ngi-container pb-20 md:pb-28">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
            {project.gallery.slice(1).map((src, i) => {
              const slideIdx = gallerySlides.indexOf(src);
              return (
                <div
                  key={`${src}-${i}`}
                  className={
                    i % 3 === 0
                      ? "md:col-span-7"
                      : i % 3 === 1
                        ? "md:col-span-5 md:mt-14"
                        : "md:col-span-12"
                  }
                >
                  <ArchitecturalMask
                    delay={(i % 3) * 0.08}
                    className="border border-[#D7C7AE] rounded-[2px] bg-[#EFE6D6] relative group"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(slideIdx >= 0 ? slideIdx : 0)}
                      aria-label={`Inspect ${project.title} detail ${i + 2}`}
                      className="ngi-image-zoom relative w-full block text-left"
                    >
                      <img
                        src={optimizeImageUrl(src, 1300, 82)}
                        alt={`${project.title} — detail view ${i + 2}`}
                        className={`w-full ${i % 3 === 2 ? "aspect-[16/9]" : "aspect-[4/5]"} object-cover`}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="absolute bottom-4 right-4 bg-[#241E18]/85 text-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[2px]">
                        <Expand size={12} />
                        <span>View</span>
                      </span>
                    </button>
                  </ArchitecturalMask>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {project.timeline_phases?.length > 0 && (
        <section className="bg-[#EFE6D6] border-y border-[#D7C7AE] text-[#241E18]" data-testid="project-timeline">
          <div className="ngi-container ngi-section">
            <FadeIn className="mb-12">
              <div className="ngi-overline mb-4">
                <ArchitecturalRule />Execution Timeline
              </div>
              <h2 className="font-serif text-3xl md:text-5xl font-light text-[#241E18]">
                {project.duration}, phased.
              </h2>
            </FadeIn>
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6 md:gap-8" stagger={0.07}>
              {project.timeline_phases.map((ph, i) => (
                <StaggerItem key={ph.phase} className="border-t border-[#9A7438]/40 pt-5">
                  <div className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#7A5415]">
                    Phase {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3 className="font-serif text-2xl mt-3 text-[#241E18]">{ph.phase}</h3>
                  <div className="text-sm text-[#5E4F3D] mt-2">{ph.duration}</div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>
      )}

      {project.testimonial_quote && (
        <section className="ngi-section ngi-container" data-testid="project-testimonial">
          <FadeIn className="max-w-4xl">
            <Quote size={36} className="text-[#7A5415] mb-8" strokeWidth={1.2} />
            <p className="font-serif text-3xl md:text-5xl font-light leading-snug text-[#241E18]">
              “{project.testimonial_quote}”
            </p>
            <div className="mt-8 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#9A7438]">
              &mdash; {project.testimonial_author}
            </div>
          </FadeIn>
        </section>
      )}

      {next && next.slug !== project.slug && (
        <section className="ngi-container pb-14" data-testid="project-next-nav">
          <Link to={`/portfolio/${next.slug}`} className="group block border-t border-[#D7C7AE] pt-10">
            <div className="ngi-overline mb-4 text-[#9A7438]">
              <ArchitecturalRule />Next Project
            </div>
            <div className="flex items-end justify-between gap-4">
              <h3 className="font-serif text-3xl md:text-5xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors max-w-2xl">
                {next.title}
              </h3>
              <ArrowUpRight
                size={26}
                className="shrink-0 text-[#9A7438] group-hover:text-[#7A5415] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
              />
            </div>
          </Link>
        </section>
      )}

      <section className="ngi-container pb-24 flex flex-wrap items-center justify-between gap-4">
        <button type="button" onClick={() => navigate("/portfolio")} className="ngi-button-secondary">
          &larr; All projects
        </button>
        <Link to="/consultation" className="magnetic ngi-button-primary gap-2">
          <span>Discuss a similar project</span>
          <ArrowUpRight size={15} />
        </Link>
      </section>

      {/* Interactive Architectural Lightbox Gallery */}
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
                className="w-11 h-11 border border-white/25 rounded-[2px] flex items-center justify-center hover:border-[#C8A46A] hover:text-[#C8A46A] transition-colors"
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
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.01 }}
                  transition={{ duration: 0.35, ease: EASING.ARCHITECTURAL }}
                  className="max-h-[74vh] max-w-full object-contain border border-white/10 rounded-[2px]"
                />
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between gap-4" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={prevSlide}
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A46A] hover:text-[#C8A46A] transition-colors rounded-[2px]"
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
                    className={`w-12 h-9 shrink-0 overflow-hidden border rounded-[2px] transition-all ${
                      sIdx === lightboxIdx ? "border-[#C8A46A] opacity-100" : "border-white/20 opacity-45 hover:opacity-80"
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
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A46A] hover:text-[#C8A46A] transition-colors rounded-[2px]"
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
