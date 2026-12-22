import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { api } from "@/lib/api";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { getWorkShowcaseProjects } from "@/data/workMedia";
import { getLocalImageMeta } from "@/lib/utils";
import { EASING } from "@/lib/animationConfig";
import PageMeta from "@/components/site/PageMeta";
import ResponsivePicture from "@/components/site/ResponsiveImage";

const EDITORIAL_SLOTS = [
  {
    colClass: "md:col-span-10 md:col-start-2",
    aspectClass: "aspect-[4/3] sm:aspect-[16/9]",
    parallax: 0,
  },
  {
    colClass: "md:col-span-9 md:col-start-3",
    aspectClass: "aspect-[4/3] sm:aspect-[16/9]",
    parallax: -10,
  },
  {
    colClass: "md:col-span-6 md:col-start-7 md:mt-28 lg:mt-40",
    aspectClass: "aspect-[16/10]",
    parallax: -12,
  },
  {
    colClass: "md:col-span-12",
    aspectClass: "aspect-[4/3] sm:aspect-[16/9]",
    parallax: 0,
  },
  {
    colClass: "md:col-span-7 md:col-start-2",
    aspectClass: "aspect-[16/10]",
    parallax: 10,
  },
  {
    colClass: "md:col-span-5 md:col-start-8 md:mt-24 lg:mt-36",
    aspectClass: "aspect-[4/3] sm:aspect-[16/11]",
    parallax: -10,
  },
];

function EditorialProjectFrame({ project, slot, index, basePath }) {
  const frameRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const leadSrc = project.leadPhoto?.src || project.cover_image;
  const meta = getLocalImageMeta(leadSrc, project.leadPhoto);
  const isWideConstrained = meta && meta.maxW <= 1024 && meta.w / meta.h >= 2.0;

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion || slot.parallax === 0 || isWideConstrained
      ? [0, 0]
      : [slot.parallax, -slot.parallax],
  );

  return (
    <article ref={frameRef} className={slot.colClass}>
      <Link
        to={`${basePath}/${project.slug}`}
        data-testid={`project-card-${project.slug}`}
        aria-label={`Open ${project.title}`}
        className="group block focus-visible:outline-none"
      >
        <m.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.15, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.06 }}
          transition={{
            duration: prefersReducedMotion ? 0.01 : 0.72,
            ease: EASING.ARCHITECTURAL,
          }}
        >
          <div
            className={`${isWideConstrained ? "" : slot.aspectClass} w-full overflow-hidden bg-[#DDD5C6]`}
            style={isWideConstrained ? { aspectRatio: `${meta.w} / ${meta.h}`, maxWidth: `${meta.w}px` } : undefined}
          >
            <m.div
              style={
                !prefersReducedMotion && slot.parallax !== 0 && !isWideConstrained
                  ? { y, scale: 1.03 }
                  : undefined
              }
              className="w-full h-full"
            >
              <ResponsivePicture
                src={leadSrc}
                alt={project.leadPhoto?.alt || project.title}
                width={meta?.w}
                height={meta?.h}
                sizes="(max-width: 768px) 100vw, 85vw"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                loading={index < 2 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : undefined}
              />
            </m.div>
          </div>
        </m.div>

        {/* Visible cleanly on touch/mobile; discreet hover/focus reveal on desktop */}
        <div className="mt-3.5 min-h-[20px] flex items-center justify-between gap-4 opacity-100 md:opacity-0 [@media(hover:none)]:opacity-100 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity duration-500">
          <div className="flex items-center gap-3">
            <span className="inline-block h-px w-5 bg-[#8C713B] shrink-0" aria-hidden="true" />
            <span className="font-serif text-base font-light tracking-[-0.01em] leading-snug text-[#10100F]">
              {project.title}
            </span>
          </div>
          {project.location && (
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#735929]">
              {project.location}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}

export default function PortfolioPage() {
  const location = useLocation();
  const basePath = location.pathname.startsWith("/work") ? "/work" : "/portfolio";
  const [rawProjects, setRawProjects] = useState(FALLBACK_PROJECTS);
  const [fromApi, setFromApi] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/projects", { bypassCache: true })
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          setRawProjects(data);
          setFromApi(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const projects = useMemo(
    () => (fromApi && rawProjects.length === 0 ? [] : getWorkShowcaseProjects(rawProjects)),
    [rawProjects, fromApi],
  );

  return (
    <div
      data-testid="portfolio-page"
      className="min-h-screen bg-[#E8E2D5] text-[#10100F] pt-28 sm:pt-36 md:pt-44 pb-24 md:pb-40"
    >
      <PageMeta
        title="Work"
        description="Selected architectural and interior design commissions by NextGen Interiors."
      />

      <h1 className="sr-only">NextGen Interiors — Selected Work</h1>

      <section aria-label="Project collection" className="ngi-container">
        {projects.length === 0 ? (
          <div className="py-24 text-center border-t border-[#10100F]/12">
            <p className="font-serif text-2xl font-light text-[#241E18]">
              Portfolio commissions are currently being curated.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-y-20 sm:gap-y-28 md:gap-y-44 md:gap-x-10 items-start">
            {projects.map((project, index) => {
              const slot = EDITORIAL_SLOTS[index % EDITORIAL_SLOTS.length];
              return (
                <EditorialProjectFrame
                  key={project.slug}
                  project={project}
                  slot={slot}
                  index={index}
                  basePath={basePath}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
