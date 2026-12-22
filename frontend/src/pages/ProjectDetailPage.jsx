import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { m, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { getProjectPhotographs } from "@/data/workMedia";
import { getLocalImageMeta } from "@/lib/utils";
import { EASING } from "@/lib/animationConfig";
import PageMeta from "@/components/site/PageMeta";
import ResponsivePicture from "@/components/site/ResponsiveImage";

const PLAYFAIR_STYLE = { fontFamily: '"Playfair Display", Georgia, serif' };
const LABEL = "text-[10.5px] font-semibold uppercase tracking-[0.24em]";

function formatCategoryLabel(category) {
  if (!category) return "Residential Architecture";
  const map = {
    residence: "Residential Architecture",
    residential: "Residential Architecture",
    commercial: "Commercial & Hospitality",
    hospitality: "Hospitality Architecture",
  };
  return map[String(category).toLowerCase()] || category;
}

/**
 * Native-resolution framing: photographs are never displayed wider than their
 * crisp pixel width (<= 1024w originals stay at their native size).
 */
function getFraming(photo, hiResMax) {
  const src = typeof photo === "string" ? photo : photo?.src;
  const extraMeta = photo && typeof photo === "object" && photo.width && photo.height
    ? { width: photo.width, height: photo.height }
    : undefined;
  const meta = getLocalImageMeta(src, extraMeta);
  if (!meta) {
    return { maxWidth: hiResMax, aspectRatio: "16 / 9", isConstrained: false, preferMaster: false, meta: null };
  }
  const isConstrained = meta.maxW <= 1024;
  return {
    maxWidth: isConstrained ? meta.w : hiResMax,
    aspectRatio: `${meta.w} / ${meta.h}`,
    isConstrained,
    preferMaster: meta.maxW >= 2400,
    meta,
  };
}

function Plate({ photo, hiResMax = 1180, eager = false, sizesHint }) {
  const prefersReducedMotion = useReducedMotion();
  const f = getFraming(photo, hiResMax);
  return (
    <m.figure
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.6, ease: EASING.ARCHITECTURAL }}
      className="mx-auto w-full"
      style={{ maxWidth: `${f.maxWidth}px` }}
    >
      <div className="w-full overflow-hidden bg-[#EFE6D6]" style={{ aspectRatio: f.aspectRatio }}>
        <ResponsivePicture
          src={photo.src}
          alt={photo.alt}
          width={f.meta?.w}
          height={f.meta?.h}
          sizes={sizesHint || `(max-width: ${f.maxWidth}px) 100vw, ${f.maxWidth}px`}
          preferMaster={f.preferMaster}
          className="w-full h-full object-cover"
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          decoding={eager ? "sync" : "async"}
        />
      </div>
    </m.figure>
  );
}

function Diptych({ photos }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <div className="mx-auto w-full max-w-[1024px] grid grid-cols-1 sm:grid-cols-2 gap-10 sm:gap-6">
      {photos.map((photo) => {
        const f = getFraming(photo, 1180);
        return (
          <m.figure
            key={photo.src}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.6, ease: EASING.ARCHITECTURAL }}
          >
            <div className="w-full overflow-hidden bg-[#EFE6D6]" style={{ aspectRatio: f.aspectRatio }}>
              <ResponsivePicture
                src={photo.src}
                alt={photo.alt}
                width={f.meta?.w}
                height={f.meta?.h}
                sizes="(max-width: 640px) 100vw, 500px"
                preferMaster={f.preferMaster}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </m.figure>
        );
      })}
    </div>
  );
}

/** Pairs two adjacent room studies near the end of the sequence; everything else is a single plate. */
function buildSequence(photos) {
  const entries = [];
  let i = 0;
  while (i < photos.length) {
    const remaining = photos.length - i;
    if (remaining === 3 && i >= 3) {
      entries.push({ type: "pair", photos: [photos[i], photos[i + 1]] });
      i += 2;
    } else {
      entries.push({ type: "single", photo: photos[i] });
      i += 1;
    }
  }
  return entries;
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
  const sequenceRef = useRef(null);

  const scrollToSequence = () => {
    const el = sequenceRef.current;
    if (!el) return;
    if (window.__ngiLenis) {
      window.__ngiLenis.scrollTo(el, { duration: 1.0, offset: -24 });
    } else {
      el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    }
  };

  const isPreview = useMemo(
    () => new URLSearchParams(location.search).get("preview") === "1",
    [location.search],
  );

  useEffect(() => {
    let active = true;
    const localMatch = FALLBACK_PROJECTS.find((p) => p.slug === slug) || null;
    setProject(localMatch);
    setStatus(localMatch ? "ready" : "loading");

    api
      .get("/projects", { bypassCache: true })
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        setAll(data);
        const matched = data.find((p) => p.slug === slug);
        if (matched && !isPreview) {
          setProject(matched);
          setStatus("ready");
        }
      })
      .catch(() => {});

    api
      .get(`/projects/${slug}`, {
        params: isPreview ? { preview: true } : undefined,
        bypassCache: true,
      })
      .then(({ data }) => {
        if (!active || !data) return;
        setProject(data);
        setStatus("ready");
      })
      .catch((err) => {
        if (!active) return;
        if (err?.response?.status === 404 || !localMatch) {
          setProject(null);
          setStatus("not-found");
        }
      });

    return () => {
      active = false;
    };
  }, [slug, isPreview]);

  const photographs = useMemo(() => getProjectPhotographs(project), [project]);

  if (status === "loading") {
    return (
      <div
        className="min-h-screen bg-[#FCFBF8] flex items-center justify-center px-6"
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
        className="ngi-container pt-40 pb-28 min-h-[75vh] bg-[#FCFBF8]"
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
  const sequence = buildSequence(photographs.slice(1));
  const idx = all.findIndex((p) => p.slug === project.slug);
  const next = all.length > 1 ? all[(idx >= 0 ? idx + 1 : 0) % all.length] : null;
  const nextCover = next ? next.cover_image || getProjectPhotographs(next)[0]?.src : null;
  const categoryLabel = formatCategoryLabel(project.category);
  const hasBrief = Boolean(project.challenge || project.concept);

  return (
    <div
      data-testid="project-detail-page"
      className="bg-[#FCFBF8] text-[#10100F] overflow-x-clip"
    >
      <PageMeta title={project.title} description={project.overview} />

      {/* 1. OPENING: title and photograph composed together on the alabaster canvas */}
      <section
        data-testid="project-hero"
        className="ngi-container pt-[112px] sm:pt-[128px] lg:pt-[136px] pb-10 sm:pb-12"
      >
        <m.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASING.ARCHITECTURAL }}
          className="mx-auto max-w-[640px] text-center"
        >
          <div className={`${LABEL} text-[#735929]`}>
            {categoryLabel}
            {project.location ? <span> &middot; {project.location}</span> : null}
          </div>
          <h1
            data-testid="project-hero-title"
            style={PLAYFAIR_STYLE}
            className="mt-4 text-[2.15rem] sm:text-[2.75rem] lg:text-[3.1rem] font-normal tracking-[-0.02em] leading-[1.08] text-[#10100F]"
          >
            {project.title}
          </h1>
          {project.overview && (
            <p className="mt-4 text-[14.5px] sm:text-[15px] leading-[1.7] text-[#5E4F3D]">
              {project.overview}
            </p>
          )}
        </m.div>

        {openingPhoto && (
          <div className="mt-9 sm:mt-10">
            <Plate photo={openingPhoto} hiResMax={960} eager />
          </div>
        )}

        {sequence.length > 0 && (
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={scrollToSequence}
              data-testid="hero-scroll-cue"
              aria-label="Scroll to project photographs"
              className="group flex flex-col items-center gap-2 text-[#6E604F] hover:text-[#10100F] transition-colors focus-visible:outline-none"
            >
              <svg width="14" height="34" viewBox="0 0 14 34" fill="none" aria-hidden="true">
                <line x1="7" y1="0" x2="7" y2="32" stroke="currentColor" strokeWidth="1" />
                <polyline points="2,27 7,32.5 12,27" stroke="currentColor" strokeWidth="1" fill="none" />
              </svg>
            </button>
          </div>
        )}
      </section>

      {/* 2. PHOTOGRAPHS: native-size plates with generous, even whitespace */}
      <div ref={sequenceRef} className="ngi-container pt-8 sm:pt-14 pb-10 space-y-16 sm:space-y-24 lg:space-y-28">
        {sequence.map((entry, i) =>
          entry.type === "pair" ? (
            <Diptych key={`pair-${i}`} photos={entry.photos} />
          ) : (
            <Plate key={`${entry.photo.src}-${i}`} photo={entry.photo} />
          ),
        )}
      </div>

      {/* 3. PROJECT NOTES: brief, approach and homeowner reflection */}
      {(hasBrief || project.testimonial_quote) && (
      <section
        data-testid="project-dossier"
        className="ngi-container pt-24 sm:pt-32 pb-24 sm:pb-32"
      >
        {hasBrief && (
          <div className="mx-auto max-w-[760px] grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 text-left">
            {project.challenge && (
              <div>
                <div className={`${LABEL} text-[#735929] mb-3`}>The Brief</div>
                <p className="text-[14.5px] leading-[1.8] text-[#4C3F30]">{project.challenge}</p>
              </div>
            )}
            {project.concept && (
              <div>
                <div className={`${LABEL} text-[#735929] mb-3`}>The Approach</div>
                <p className="text-[14.5px] leading-[1.8] text-[#4C3F30]">{project.concept}</p>
              </div>
            )}
          </div>
        )}

        {project.testimonial_quote && (
          <blockquote
            className={`mx-auto max-w-[680px] text-center ${hasBrief ? "mt-20 sm:mt-24" : ""}`}
          >
            <p
              style={PLAYFAIR_STYLE}
              className="text-[1.25rem] sm:text-[1.5rem] italic font-normal leading-[1.5] text-[#241E18]"
            >
              &ldquo;{project.testimonial_quote}&rdquo;
            </p>
            {project.testimonial_author && (
              <footer className={`mt-5 ${LABEL} text-[#6E604F]`}>{project.testimonial_author}</footer>
            )}
          </blockquote>
        )}
      </section>
      )}

      {/* 4. NEXT PROJECT + RETURN */}
      <nav
        aria-label="Project gallery navigation"
        data-testid="project-next-nav"
        className="border-t border-[#10100F]/12 pt-14 sm:pt-16 pb-14 sm:pb-20"
      >
        <div className="ngi-container">
          {next && next.slug !== project.slug && nextCover && (
            <Link
              to={`${basePath}/${next.slug}`}
              data-testid="next-project-link"
              aria-label={`Next project: ${next.title}`}
              className="group block mx-auto max-w-[520px] focus-visible:outline-none"
            >
              <div className={`${LABEL} text-center text-[#6E604F] mb-5`}>Next Project</div>
              <div className="relative overflow-hidden aspect-[16/9] bg-[#EFE6D6]">
                <ResponsivePicture
                  src={nextCover}
                  alt={next.title}
                  sizes="(max-width: 560px) 100vw, 520px"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.015]"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-[#8D847C]/0 group-hover:bg-[#8D847C]/35 transition-colors duration-300" />
              </div>
              <div className="mt-5 flex items-center justify-center gap-3 text-center">
                <span
                  style={PLAYFAIR_STYLE}
                  className="text-[1.35rem] sm:text-[1.6rem] tracking-[-0.01em] text-[#10100F]"
                >
                  {next.title}
                </span>
                <ArrowRight
                  size={15}
                  className="text-[#8C713B] transition-transform duration-300 group-hover:translate-x-1"
                />
              </div>
            </Link>
          )}

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-10">
            <Link
              to={basePath}
              data-testid="back-to-work-link"
              className="group inline-flex items-center gap-3 py-2.5 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.24em] text-[#10100F] hover:text-[#735929] transition-colors"
            >
              <ArrowLeft
                size={14}
                className="text-[#8C713B] transition-transform duration-300 group-hover:-translate-x-1"
              />
              <span>All Work</span>
            </Link>
            <Link
              to="/consultation"
              className="inline-flex items-center py-2.5 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6E604F] hover:text-[#10100F] transition-colors"
            >
              Begin a Project
            </Link>
          </div>
        </div>
      </nav>
    </div>
  );
}
