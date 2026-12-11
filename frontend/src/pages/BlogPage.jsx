import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { api } from "@/lib/api";
import { optimizeImageUrl } from "@/lib/utils";
import { FALLBACK_BLOG_POSTS } from "@/data/catalog";
import { EASING } from "@/lib/animationConfig";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

export default function BlogPage() {
  const [allPosts, setAllPosts] = useState(FALLBACK_BLOG_POSTS);
  const [category, setCategory] = useState("all");
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    api
      .get("/blog")
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setAllPosts(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(allPosts.map((p) => p.category).filter(Boolean)))],
    [allPosts],
  );

  const visiblePosts = useMemo(
    () => (category === "all" ? allPosts : allPosts.filter((p) => p.category === category)),
    [allPosts, category],
  );

  return (
    <div data-testid="blog-page" className="ngi-page-shell bg-[#FCFBF8]">
      <PageMeta
        title="Journal"
        description="Field notes, material diaries, lighting essays, and studio reflections from NextGen Interiors."
      />

      <section className="ngi-page-hero border-b border-[#8C713B]/25 bg-[#FCFBF8]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Journal
          </div>
          <h1 className="ngi-page-title max-w-4xl">
            <RevealText text="Field notes, material diaries," immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">letters home</em>.
          </h1>
          <p className="mt-8 max-w-2xl ngi-page-body">
            Long-form writing from the studio. About materials, the practice, the homes we have built, and the craft behind them.
          </p>
        </FadeIn>
      </section>

      <section className="ngi-container py-12 md:py-16">
        <div className="flex flex-wrap gap-2.5 mb-14 border-b border-[#D7C7AE] pb-6" role="group" aria-label="Filter journal by category">
          {categories.map((c) => {
            const active = category === c;
            const count = c === "all" ? allPosts.length : allPosts.filter((p) => p.category === c).length;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={active}
                data-testid={`blog-filter-${c}`}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 text-[11px] font-semibold tracking-[0.18em] uppercase transition-all duration-300 border ${
                  active
                    ? "bg-[#7A5415] text-white border-[#7A5415]"
                    : "bg-[#FCFBF8] text-[#10100F] border-[#8C713B]/35 hover:border-[#735929]"
                }`}
              >
                <span>{c === "all" ? "All Essays" : c}</span>
                <span className={`text-[10px] ${active ? "text-[#E4C991]" : "text-[#5E4F3D]"}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16 pb-16">
          <AnimatePresence mode="popLayout">
            {visiblePosts.map((p, i) => (
              <motion.article
                layout={!prefersReducedMotion}
                key={p.id || p.slug}
                initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.45, delay: prefersReducedMotion ? 0 : (i % 4) * 0.05, ease: EASING.ARCHITECTURAL }}
                className={i % 2 === 1 ? "md:mt-16" : ""}
              >
                <Link to={`/journal/${p.slug}`} className="group block" data-testid={`blog-card-${p.slug}`}>
                  <ArchitecturalMask delay={(i % 2) * 0.08} className="aspect-[5/4] bg-[#EFE6D6] overflow-hidden mb-5">
                    <div className="ngi-image-zoom w-full h-full">
                      <img
                        src={optimizeImageUrl(p.cover_image, 1000, 80)}
                        alt={p.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </ArchitecturalMask>
                  <div className="ngi-page-label mb-3 text-[#7A5415]">
                    {p.category} &middot; {p.read_time} min read
                  </div>
                  <h2 className="font-serif text-3xl md:text-4xl font-light leading-tight text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                    {p.title}
                  </h2>
                  <p className="mt-4 ngi-page-body">{p.excerpt}</p>
                  <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A5415] ngi-link-underline">
                    <span>Read article</span>
                    <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>

        {visiblePosts.length === 0 && (
          <p className="text-center text-[#5E4F3D] py-20">No articles in this category yet.</p>
        )}
      </section>
    </div>
  );
}
