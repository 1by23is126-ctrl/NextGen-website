import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUpRight, LayoutGrid, List } from "lucide-react";
import { api } from "@/lib/api";
import { optimizeImageUrl } from "@/lib/utils";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

const RESIDENTIAL_CATEGORIES = new Set(["residential", "villa", "apartment", "kitchen", "bedroom"]);
const COMMERCIAL_CATEGORIES = new Set(["commercial", "office"]);

const FILTERS = [
  { key: "all", label: "All Works" },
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

export default function PortfolioPage() {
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

  const [leadProject, ...restProjects] = visible;
  const activePreview = visible[hoveredIdx] || visible[0];

  return (
    <div data-testid="portfolio-page" className="pt-20 md:pt-24">
      <PageMeta
        title="Work"
        description="Selected residential, hospitality, kitchen, bedroom, and workplace architecture projects across Bengaluru, Mumbai, Pune, Delhi, Hyderabad, and Goa."
      />

      <section className="ngi-page-hero border-b border-[#D7C7AE] bg-[#FFFFFF]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Selected Work
          </div>
          <h1 className="ngi-page-title max-w-5xl">
            <RevealText text="Completed spaces" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">across India</em>.
          </h1>
          <p className="mt-6 max-w-2xl ngi-page-body">
            Residences, coastal hospitality, and design-led workplaces photographed after handover.
          </p>
        </FadeIn>
      </section>

      <section className="ngi-container border-b border-[#D7C7AE] py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects by category">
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
                className={`inline-flex items-center gap-2 rounded-[2px] px-3.5 py-2 text-[11px] font-semibold tracking-[0.18em] uppercase transition-all duration-300 border ${
                  active
                    ? "bg-[#7A5415] text-white border-[#7A5415]"
                    : "bg-[#FFFFFF] text-[#241E18] border-[#D7C7AE] hover:border-[#7A5415]"
                }`}
              >
                <span>{f.label}</span>
                <span className={`text-[10px] ${active ? "text-[#E4C991]" : "text-[#7A6A56]"}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center border border-[#D7C7AE] rounded-[2px] p-1 bg-[#FFFFFF] self-start lg:self-auto" role="group" aria-label="Portfolio view mode">
          <button
            type="button"
            onClick={() => setViewMode("exhibition")}
            aria-pressed={viewMode === "exhibition"}
            data-testid="portfolio-view-exhibition"
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] rounded-[2px] transition-colors ${
              viewMode === "exhibition" ? "bg-[#7A5415] text-white" : "text-[#5E4F3D] hover:text-[#241E18]"
            }`}
          >
            <LayoutGrid size={12} />
            <span>Exhibition</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("index")}
            aria-pressed={viewMode === "index"}
            data-testid="portfolio-view-index"
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] rounded-[2px] transition-colors ${
              viewMode === "index" ? "bg-[#7A5415] text-white" : "text-[#5E4F3D] hover:text-[#241E18]"
            }`}
          >
            <List size={12} />
            <span>Index</span>
          </button>
        </div>
      </section>

      <section className="ngi-container py-16 md:py-24">
        <AnimatePresence mode="wait">
          {viewMode === "exhibition" ? (
            <motion.div
              key="view-exhibition"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {leadProject && (
                <div className="mb-16 md:mb-24 pb-14 md:pb-20 border-b border-[#D7C7AE]">
                  <Link
                    to={`/portfolio/${leadProject.slug}`}
                    className="group grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
                    data-testid={`project-card-${leadProject.slug}`}
                  >
                    <div className="lg:col-span-7">
                      <ArchitecturalMask className="aspect-[16/10] bg-[#EFE6D6] border border-[#D7C7AE] rounded-[2px] relative">
                        <div className="ngi-image-zoom relative w-full h-full">
                          <img
                            src={optimizeImageUrl(leadProject.cover_image, 1400, 82)}
                            alt={leadProject.title}
                            className="w-full h-full object-cover"
                            loading="eager"
                            decoding="async"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241E18]/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-6">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F7F4EF]">
                              Open Case Study
                            </span>
                            <ArrowUpRight size={16} className="text-[#E4C991]" />
                          </div>
                        </div>
                      </ArchitecturalMask>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="ngi-overline mb-4">
                        <ArchitecturalRule immediate />
                        {leadProject.category} &middot; {leadProject.year}
                      </div>
                      <h2 className="font-serif text-3xl md:text-5xl font-light leading-[1.08] text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                        {leadProject.title}
                      </h2>
                      <div className="mt-3 text-xs uppercase tracking-[0.18em] text-[#6E604F]">
                        {leadProject.location}
                        {leadProject.area ? ` · ${leadProject.area}` : ""}
                        {leadProject.duration ? ` · ${leadProject.duration}` : ""}
                      </div>
                      {leadProject.overview && (
                        <p className="mt-6 ngi-page-body">{leadProject.overview}</p>
                      )}
                      <div className="mt-8 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline">
                        <span>Read case study</span>
                        <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </div>
                  </Link>
                </div>
              )}

              {restProjects.length > 0 && (
                <motion.div layout className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
                  <AnimatePresence mode="popLayout">
                    {restProjects.map((p, i) => {
                      const span =
                        i % 4 === 0
                          ? "md:col-span-6"
                          : i % 4 === 1
                            ? "md:col-span-6 md:mt-14"
                            : i % 4 === 2
                              ? "md:col-span-5"
                              : "md:col-span-7 md:mt-10";
                      return (
                        <motion.div
                          layout
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                          transition={{ duration: 0.45, delay: (i % 4) * 0.05, ease: EASING.ARCHITECTURAL }}
                          key={p.slug}
                          className={span}
                        >
                          <Link to={`/portfolio/${p.slug}`} className="group block" data-testid={`project-card-${p.slug}`}>
                            <ArchitecturalMask
                              delay={(i % 3) * 0.06}
                              className={`bg-[#EFE6D6] border border-[#D7C7AE] rounded-[2px] relative ${
                                i % 3 === 0 ? "aspect-[16/11]" : "aspect-[5/4]"
                              }`}
                            >
                              <div className="ngi-image-zoom relative w-full h-full">
                                <img
                                  src={optimizeImageUrl(p.cover_image, 1100, 80)}
                                  alt={p.title}
                                  className="w-full h-full object-cover"
                                  loading="lazy"
                                  decoding="async"
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241E18]/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-5">
                                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F7F4EF]">
                                    {p.area ? `${p.area} · ` : ""}View Case Study
                                  </span>
                                  <ArrowUpRight size={15} className="text-[#E4C991]" />
                                </div>
                              </div>
                            </ArchitecturalMask>

                            <div className="flex items-start justify-between mt-5 gap-4">
                              <div>
                                <div className="ngi-page-label">
                                  {p.category} &middot; {p.location} &middot; {p.year}
                                </div>
                                <h2 className="font-serif text-2xl md:text-3xl font-light mt-2 text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                                  {p.title}
                                </h2>
                              </div>
                              <ArrowUpRight
                                size={20}
                                className="mt-2 shrink-0 text-[#9A7438] group-hover:text-[#7A5415] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
                              />
                            </div>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="view-index"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.3, ease: EASING.ARCHITECTURAL }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
            >
              <div className="lg:col-span-7 divide-y divide-[#D7C7AE] border-y border-[#D7C7AE]">
                {visible.map((p, idx) => {
                  const isActive = hoveredIdx === idx;
                  return (
                    <Link
                      key={p.slug}
                      to={`/portfolio/${p.slug}`}
                      data-testid={`project-card-${p.slug}`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onFocus={() => setHoveredIdx(idx)}
                      className={`group py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-opacity duration-300 ${
                        isActive ? "opacity-100" : "opacity-55 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-baseline gap-5 transition-transform duration-300 group-hover:translate-x-2">
                        <span className={`font-serif text-lg ${isActive ? "text-[#7A5415]" : "text-[#9A7438]"}`}>
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <h2 className="font-serif text-2xl md:text-3xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                            {p.title}
                          </h2>
                          <div className="text-xs text-[#6E604F] mt-1">
                            {p.location} &middot; {p.area}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 pl-9 sm:pl-0">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E604F]">
                          {p.category} &middot; {p.year}
                        </span>
                        <ArrowUpRight size={16} className={isActive ? "text-[#7A5415]" : "text-[#9A7438]"} />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {activePreview && (
                <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-28">
                  <div className="aspect-[4/5] relative overflow-hidden border border-[#D7C7AE] rounded-[2px] bg-[#EFE6D6]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activePreview.slug}
                        src={optimizeImageUrl(activePreview.cover_image, 1000, 82)}
                        alt={activePreview.title}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0.3, clipPath: "inset(8% 0% 0% 0%)", scale: 1.05 }
                        }
                        animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0.2 }}
                        transition={{ duration: 0.42, ease: EASING.ARCHITECTURAL }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </AnimatePresence>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#241E18]/70 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-5 left-5 right-5 text-[#F7F4EF]">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E4C991]">
                        {activePreview.location} &middot; {activePreview.area}
                      </div>
                      <div className="font-serif text-2xl font-light mt-1">{activePreview.title}</div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {visible.length === 0 && (
          <div className="text-center py-20 border border-[#D7C7AE] bg-white rounded-[2px]">
            <p className="text-[#5E4F3D] mb-6">No projects in this category yet.</p>
            <button type="button" onClick={() => setFilter("all")} className="ngi-button-secondary">
              View all projects
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
