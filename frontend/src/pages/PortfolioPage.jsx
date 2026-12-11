import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api";
import { optimizeImageUrl } from "@/lib/utils";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

const RESIDENTIAL_CATEGORIES = new Set(["residential", "villa", "apartment", "kitchen", "bedroom"]);
const COMMERCIAL_CATEGORIES = new Set(["commercial", "office"]);

const FILTERS = [
  { key: "all", label: "All" },
  { key: "residential", label: "Residential" },
  { key: "commercial", label: "Commercial" },
  { key: "villa", label: "Villa" },
  { key: "apartment", label: "Apartment" },
  { key: "kitchen", label: "Kitchen" },
  { key: "bedroom", label: "Bedroom" },
  { key: "office", label: "Office" },
];

function matchesFilter(project, filterKey) {
  if (filterKey === "all") return true;
  if (filterKey === "residential") return RESIDENTIAL_CATEGORIES.has(project.category);
  if (filterKey === "commercial") return COMMERCIAL_CATEGORIES.has(project.category);
  return project.category === filterKey;
}

/**
 * Curated asymmetric editorial grid placements inspired by architectural monographs.
 * Cycles gracefully so every archive length maintains intentional rhythm and negative space.
 */
function getEditorialPlacement(index, total) {
  if (total === 1) {
    return {
      colClass: "md:col-span-10 md:col-start-2",
      aspectClass: "aspect-[16/10]",
      imageWidth: 1600,
      isLead: true,
    };
  }

  if (total === 2) {
    return index === 0
      ? {
          colClass: "md:col-span-12",
          aspectClass: "aspect-[16/9] lg:aspect-[19/10]",
          imageWidth: 1800,
          isLead: true,
        }
      : {
          colClass: "md:col-span-8 md:col-start-5",
          aspectClass: "aspect-[16/10]",
          imageWidth: 1400,
          isLead: false,
        };
  }

  const slot = index % 6;
  switch (slot) {
    case 0:
      return {
        colClass: "md:col-span-12",
        aspectClass: "aspect-[16/10] md:aspect-[19/10]",
        imageWidth: 1800,
        isLead: true,
      };
    case 1:
      return {
        colClass: "md:col-span-5 md:col-start-1",
        aspectClass: "aspect-[4/5]",
        imageWidth: 1200,
        isLead: false,
      };
    case 2:
      return {
        colClass: "md:col-span-6 md:col-start-7 md:mt-24 lg:mt-32",
        aspectClass: "aspect-[16/10]",
        imageWidth: 1300,
        isLead: false,
      };
    case 3:
      return {
        colClass: "md:col-span-9 md:col-start-3",
        aspectClass: "aspect-[16/10]",
        imageWidth: 1500,
        isLead: false,
      };
    case 4:
      return {
        colClass: "md:col-span-6 md:col-start-1 md:mt-16 lg:mt-24",
        aspectClass: "aspect-[5/4]",
        imageWidth: 1300,
        isLead: false,
      };
    case 5:
    default:
      return {
        colClass: "md:col-span-5 md:col-start-8",
        aspectClass: "aspect-[4/5]",
        imageWidth: 1200,
        isLead: false,
      };
  }
}

export default function PortfolioPage() {
  const location = useLocation();
  const basePath = location.pathname.startsWith("/work") ? "/work" : "/portfolio";
  const [filter, setFilter] = useState("all");
  const [viewMode, setViewMode] = useState("exhibition"); // exhibition | index
  const [hoveredIdx, setHoveredIdx] = useState(0);
  const [projects, setProjects] = useState(FALLBACK_PROJECTS);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    api
      .get("/projects")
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

  const visible = useMemo(
    () => projects.filter((p) => matchesFilter(p, filter)),
    [projects, filter],
  );

  useEffect(() => {
    setHoveredIdx(0);
  }, [filter, viewMode]);

  const activePreview = visible[hoveredIdx] || visible[0];

  return (
    <div data-testid="portfolio-page" className="bg-[#FCFBF8] pt-24 md:pt-28 pb-24 md:pb-36">
      <PageMeta
        title="Work"
        description="Selected residential, hospitality, kitchen, bedroom, and workplace architecture projects across Bengaluru, Mumbai, Pune, Delhi, Hyderabad, and Goa."
      />

      {/* Minimal Editorial Header */}
      <header className="ngi-container pt-10 pb-12 md:pt-16 md:pb-16">
        <FadeIn>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div>
              <div className="ngi-overline mb-5">
                <ArchitecturalRule immediate />Selected Work
              </div>
              <h1 className="ngi-page-title max-w-4xl">
                <RevealText text="Completed spaces" immediate delay={0.06} />{" "}
                <em className="text-[#7A5415]">across India</em>.
              </h1>
            </div>
            <p className="max-w-sm text-sm md:text-[15px] leading-[1.75] text-[#5E4F3D] lg:text-right">
              Residences, coastal hospitality, and design-led workplaces photographed after handover.
            </p>
          </div>
        </FadeIn>
      </header>

      {/* Understated Typographic Filter & View Switch */}
      <nav
        aria-label="Work archive controls"
        className="ngi-container pb-12 md:pb-20"
      >
        <div className="border-b border-[#D7C7AE]/80 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div
            className="flex items-center gap-x-6 gap-y-3 flex-wrap"
            role="group"
            aria-label="Filter projects by category"
          >
            {FILTERS.map((f) => {
              const count = projects.filter((p) => matchesFilter(p, f.key)).length;
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  data-testid={`filter-${f.key}`}
                  aria-pressed={active}
                  onClick={() => setFilter(f.key)}
                  className={`relative pb-1 text-[11px] tracking-[0.2em] uppercase transition-colors duration-300 ${
                    active
                      ? "text-[#241E18] font-semibold"
                      : "text-[#6E604F] hover:text-[#241E18] font-medium"
                  }`}
                >
                  <span>{f.label}</span>
                  {active && (
                    <span className="ml-1.5 text-[10px] text-[#7A5415] font-normal">
                      {String(count).padStart(2, "0")}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="work-filter-underline"
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.35, ease: EASING.ARCHITECTURAL }}
                      className="absolute left-0 right-0 -bottom-[17px] h-[1.5px] bg-[#7A5415] hidden lg:block"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-5 self-start lg:self-auto"
            role="group"
            aria-label="Portfolio view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("exhibition")}
              aria-pressed={viewMode === "exhibition"}
              data-testid="portfolio-view-exhibition"
              className={`text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 ${
                viewMode === "exhibition"
                  ? "text-[#7A5415] font-semibold"
                  : "text-[#6E604F] hover:text-[#241E18]"
              }`}
            >
              Gallery
            </button>
            <span aria-hidden="true" className="text-[#D7C7AE] text-xs select-none">
              /
            </span>
            <button
              type="button"
              onClick={() => setViewMode("index")}
              aria-pressed={viewMode === "index"}
              data-testid="portfolio-view-index"
              className={`text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 ${
                viewMode === "index"
                  ? "text-[#7A5415] font-semibold"
                  : "text-[#6E604F] hover:text-[#241E18]"
              }`}
            >
              Index
            </button>
          </div>
        </div>
      </nav>

      {/* Main Archive Canvas */}
      <section className="ngi-container">
        <AnimatePresence mode="wait">
          {viewMode === "exhibition" ? (
            <motion.div
              key={`view-exhibition-${filter}`}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.3, ease: EASING.ARCHITECTURAL }}
              className="grid grid-cols-1 md:grid-cols-12 gap-y-20 md:gap-y-32 md:gap-x-10 items-start"
            >
              {visible.map((p, i) => {
                const { colClass, aspectClass, imageWidth, isLead } = getEditorialPlacement(
                  i,
                  visible.length,
                );

                return (
                  <motion.article
                    key={p.slug}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0.01 : 0.7,
                      delay: prefersReducedMotion ? 0 : (i % 3) * 0.06,
                      ease: EASING.ARCHITECTURAL,
                    }}
                    className={colClass}
                  >
                    <Link
                      to={`${basePath}/${p.slug}`}
                      className="group block focus-visible:outline-none"
                      data-testid={`project-card-${p.slug}`}
                    >
                      <ArchitecturalMask
                        immediate={i === 0}
                        delay={i === 0 ? 0.05 : 0}
                        className={`${aspectClass} bg-[#EFE6D6] relative overflow-hidden`}
                      >
                        <img
                          src={optimizeImageUrl(p.cover_image, imageWidth, 84)}
                          alt={`${p.title} — ${p.location}`}
                          className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                          loading={i < 2 ? "eager" : "lazy"}
                          fetchPriority={i === 0 ? "high" : undefined}
                          decoding="async"
                        />
                      </ArchitecturalMask>

                      <div className="mt-4 md:mt-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <h2
                            className={`font-serif font-light tracking-tight text-[#241E18] group-hover:text-[#7A5415] transition-colors duration-300 ${
                              isLead
                                ? "text-2xl sm:text-3xl md:text-[2.25rem] leading-[1.12]"
                                : "text-2xl md:text-[1.85rem] leading-[1.15]"
                            }`}
                          >
                            {p.title}
                          </h2>
                          <div className="mt-1.5 text-[11px] uppercase tracking-[0.2em] text-[#6E604F]">
                            {p.location}
                            {p.year ? ` · ${p.year}` : ""}
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 shrink-0">
                          <span>View Project</span>
                          <ArrowUpRight size={13} />
                        </span>
                      </div>
                    </Link>
                  </motion.article>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key={`view-index-${filter}`}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.32, ease: EASING.ARCHITECTURAL }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start"
            >
              <div className="lg:col-span-7 divide-y divide-[#D7C7AE]/75 border-y border-[#D7C7AE]/75">
                {visible.map((p, idx) => {
                  const isActive = hoveredIdx === idx;
                  return (
                    <Link
                      key={p.slug}
                      to={`${basePath}/${p.slug}`}
                      data-testid={`project-card-${p.slug}`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onFocus={() => setHoveredIdx(idx)}
                      className={`group py-6 md:py-7 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 transition-opacity duration-300 ${
                        isActive ? "opacity-100" : "opacity-55 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-baseline gap-5 md:gap-7 transition-transform duration-300 group-hover:translate-x-2">
                        <span
                          className={`text-[11px] tracking-[0.2em] uppercase shrink-0 ${
                            isActive ? "text-[#7A5415]" : "text-[#9A7438]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <h2 className="font-serif text-2xl md:text-[2rem] font-light leading-tight text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                            {p.title}
                          </h2>
                          <div className="text-[11px] uppercase tracking-[0.18em] text-[#6E604F] mt-1.5">
                            {p.location}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 pl-9 sm:pl-0 shrink-0">
                        <span className="text-[11px] uppercase tracking-[0.2em] text-[#6E604F]">
                          {p.year}
                        </span>
                        <ArrowUpRight
                          size={15}
                          className={`transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isActive ? "text-[#7A5415]" : "text-[#9A7438]"
                          }`}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {activePreview && (
                <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-28">
                  <Link
                    to={`${basePath}/${activePreview.slug}`}
                    className="group block focus-visible:outline-none"
                    aria-label={`Open ${activePreview.title}`}
                  >
                    <div className="aspect-[4/5] relative overflow-hidden bg-[#EFE6D6]">
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={activePreview.slug}
                          src={optimizeImageUrl(activePreview.cover_image, 1100, 84)}
                          alt={`${activePreview.title} — ${activePreview.location}`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0.25, clipPath: "inset(6% 0% 0% 0%)", scale: 1.04 }
                          }
                          animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.2 }}
                          transition={{ duration: 0.45, ease: EASING.ARCHITECTURAL }}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </AnimatePresence>
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-4">
                      <span className="font-serif text-xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                        {activePreview.title}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#6E604F] shrink-0">
                        {activePreview.area}
                      </span>
                    </div>
                  </Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {visible.length === 0 && (
          <div className="py-24 text-center border-t border-[#D7C7AE]/80">
            <p className="font-serif text-2xl font-light text-[#5E4F3D] mb-6">
              No projects in this category yet.
            </p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="ngi-link-underline text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415]"
            >
              View all works &rarr;
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
