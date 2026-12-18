import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { api } from "@/lib/api";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { getWorkShowcaseProjects } from "@/data/workMedia";
import { EASING } from "@/lib/animationConfig";
import PageMeta from "@/components/site/PageMeta";
import ResponsivePicture from "@/components/site/ResponsiveImage";

const EDITORIAL_SLOTS = [
  {
    colClass: "md:col-span-10 md:col-start-2",
    aspectClass: "aspect-[4/3] sm:aspect-[16/9]",
    imageWidth: 1800,
    parallax: 0,
    expandInset: "inset(0% 5% 0% 5%)",
  },
  {
    colClass: "md:col-span-9 md:col-start-3",
    aspectClass: "aspect-[4/3] sm:aspect-[16/9]",
    imageWidth: 1800,
    parallax: -14,
    expandInset: "inset(0% 4% 0% 4%)",
  },
  {
    colClass: "md:col-span-6 md:col-start-7 md:mt-28 lg:mt-40",
    aspectClass: "aspect-[16/10]",
    imageWidth: 1400,
    parallax: -18,
    expandInset: null,
  },
  {
    colClass: "md:col-span-12",
    aspectClass: "aspect-[4/3] sm:aspect-[16/9]",
    imageWidth: 1920,
    parallax: 0,
    expandInset: "inset(0% 8% 0% 8%)",
  },
  {
    colClass: "md:col-span-7 md:col-start-2",
    aspectClass: "aspect-[16/10]",
    imageWidth: 1400,
    parallax: 16,
    expandInset: null,
  },
  {
    colClass: "md:col-span-5 md:col-start-8 md:mt-24 lg:mt-36",
    aspectClass: "aspect-[4/3] sm:aspect-[16/11]",
    imageWidth: 1300,
    parallax: -16,
    expandInset: null,
  },
];

function EditorialProjectFrame({ project, slot, index, basePath }) {
  const frameRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: slot.expandInset ? ["start end", "center center"] : ["start end", "end start"],
  });

  const clipPath = useTransform(
    scrollYProgress,
    [0.05, 0.9],
    prefersReducedMotion || !slot.expandInset
      ? ["inset(0% 0% 0% 0%)", "inset(0% 0% 0% 0%)"]
      : [slot.expandInset, "inset(0% 0% 0% 0%)"],
  );

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion || slot.parallax === 0
      ? [0, 0]
      : [slot.parallax, -slot.parallax],
  );

  const isLead = index === 0;

  return (
    <article ref={frameRef} className={slot.colClass}>
      <Link
        to={`${basePath}/${project.slug}`}
        data-testid={`project-card-${project.slug}`}
        aria-label={`Open ${project.title}`}
        className="group block focus-visible:outline-none"
      >
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 1 }
              : isLead
                ? { opacity: 0.4, clipPath: "inset(6% 0% 0% 0%)" }
                : { opacity: 0, y: 24 }
          }
          whileInView={
            isLead
              ? { opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }
              : { opacity: 1, y: 0 }
          }
          viewport={{ once: true, amount: 0.06 }}
          transition={{
            duration: prefersReducedMotion ? 0.01 : 0.95,
            ease: EASING.ARCHITECTURAL,
          }}
        >
          <motion.div
            style={slot.expandInset && !prefersReducedMotion ? { clipPath } : undefined}
            className={`${slot.aspectClass} w-full overflow-hidden bg-[#DDD5C6] will-change-[clip-path]`}
          >
            <motion.div
              style={!prefersReducedMotion && slot.parallax !== 0 ? { y, scale: 1.07 } : undefined}
              className="w-full h-full will-change-transform"
            >
              <ResponsivePicture
                src={project.leadPhoto?.src || project.cover_image}
                alt={project.leadPhoto?.alt || project.title}
                sizes="(max-width: 768px) 100vw, 85vw"
                width={slot.imageWidth}
                className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.025]"
                loading={index < 2 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : undefined}
              />
            </motion.div>
          </motion.div>
        </motion.div>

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

  useEffect(() => {
    let active = true;
    api
      .get("/projects")
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setRawProjects(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const projects = useMemo(
    () => getWorkShowcaseProjects(rawProjects),
    [rawProjects],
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
      </section>
    </div>
  );
}
