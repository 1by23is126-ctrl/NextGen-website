import { Fragment, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api";
import { FALLBACK_BLOG_POSTS } from "@/data/catalog";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import ResponsivePicture from "@/components/site/ResponsiveImage";

function renderFormattedInline(text) {
  const tokens = text.split(/(\*\*.*?\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[#241E18]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("*") && token.endsWith("*")) {
      return (
        <em key={idx} className="italic text-[#5E4F3D]">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

export default function BlogDetailPage() {
  const { slug } = useParams();
  const localMatch = FALLBACK_BLOG_POSTS.find((p) => p.slug === slug) || null;
  const [post, setPost] = useState(localMatch);
  const [related, setRelated] = useState(
    FALLBACK_BLOG_POSTS.filter((p) => p.slug !== slug).slice(0, 2),
  );
  const [status, setStatus] = useState(localMatch ? "ready" : "loading");

  useEffect(() => {
    let active = true;
    const matched = FALLBACK_BLOG_POSTS.find((p) => p.slug === slug) || null;
    setPost(matched);
    setStatus(matched ? "ready" : "loading");

    api
      .get("/blog")
      .then(({ data }) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setRelated(data.filter((p) => p.slug !== slug).slice(0, 2));
        const remoteMatch = data.find((p) => p.slug === slug);
        if (remoteMatch) {
          setPost(remoteMatch);
          setStatus("ready");
        } else if (!matched) {
          setStatus("not-found");
        }
      })
      .catch(() => {
        if (active && !matched) {
          setStatus("not-found");
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (status === "loading") {
    return (
      <div className="ngi-container pt-40 pb-24 min-h-[60vh]" data-testid="blog-loading">
        <PageMeta title="Loading Article" />
        <p className="text-[#5E4F3D]">Loading article…</p>
      </div>
    );
  }

  if (status === "not-found" || !post) {
    return (
      <div className="ngi-container pt-40 pb-28 min-h-[70vh]" data-testid="blog-not-found">
        <PageMeta title="Article Not Found" />
        <div className="ngi-overline mb-4">
          <ArchitecturalRule immediate />404
        </div>
        <h1 className="ngi-page-title max-w-none">Article not found.</h1>
        <p className="mt-6 ngi-page-body max-w-lg">
          This journal entry could not be found. Browse all essays from the studio instead.
        </p>
        <Link to="/journal" className="mt-10 inline-flex ngi-button-primary">
          &larr; Back to Journal
        </Link>
      </div>
    );
  }

  return (
    <article data-testid="blog-detail-page" className="ngi-page-shell bg-[#FCFBF8]">
      <PageMeta title={post.title} description={post.excerpt} />

      <header className="ngi-page-hero max-w-4xl">
        <Link
          to="/journal"
          className="inline-flex items-center min-h-[44px] text-[11px] font-semibold tracking-[0.22em] uppercase text-[#5E4F3D] ngi-link-underline hover:text-[#735929]"
        >
          &larr; Journal
        </Link>
        <FadeIn className="mt-8 max-w-4xl">
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />
            {post.category} &middot; {post.read_time} min read
          </div>
          <h1 className="ngi-page-title max-w-none">
            <RevealText text={post.title} immediate delay={0.1} />
          </h1>
          <div className="mt-8 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#6E604F]">
            By {post.author}
          </div>
        </FadeIn>
      </header>

      <section className="ngi-container">
        <ArchitecturalMask immediate className="aspect-[16/9] bg-[#EFE6D6] overflow-hidden">
          <div className="ngi-image-zoom w-full h-full">
            <ResponsivePicture
              src={post.cover_image}
              alt={post.title}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="w-full h-full object-cover"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </ArchitecturalMask>
      </section>

      <section className="ngi-container py-16 md:py-24">
        <FadeIn className="max-w-2xl mx-auto">
          <div className="text-[#5E4F3D] leading-relaxed text-base md:text-lg space-y-7">
            {post.content.split("\n\n").map((para, i) => {
              const trimmed = para.trim();
              if (trimmed.startsWith("**") && trimmed.endsWith("**") && !trimmed.slice(2, -2).includes("**")) {
                return (
                  <h2 key={i} className="font-serif text-2xl md:text-3xl font-light text-[#241E18] pt-4">
                    {trimmed.slice(2, -2)}
                  </h2>
                );
              }
              return (
                <p key={i} className="leading-[1.85]">
                  {renderFormattedInline(trimmed)}
                </p>
              );
            })}
          </div>
        </FadeIn>
      </section>

      {related.length > 0 && (
        <section className="bg-[#EFE6D6] border-t border-[#D7C7AE]">
          <div className="ngi-container ngi-section">
            <FadeIn className="mb-10">
              <div className="ngi-overline mb-4">
                <ArchitecturalRule />Continue Reading
              </div>
              <h2 className="ngi-section-heading">More from the journal.</h2>
            </FadeIn>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {related.map((p, i) => (
                <Link key={p.id || p.slug} to={`/journal/${p.slug}`} className="group block">
                  <ArchitecturalMask delay={i * 0.08} className="aspect-[5/4] bg-[#EFE6D6] overflow-hidden mb-5">
                    <div className="ngi-image-zoom w-full h-full">
                      <ResponsivePicture
                        src={p.cover_image}
                        alt={p.title}
                        sizes="(max-width: 768px) 100vw, 48vw"
                        className="w-full h-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  </ArchitecturalMask>
                  <div className="ngi-page-label mb-2 text-[#7A5415]">
                    {p.category} &middot; {p.read_time} min read
                  </div>
                  <h3 className="font-serif text-2xl md:text-3xl font-light text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                    {p.title}
                  </h3>
                  <div className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A5415] ngi-link-underline">
                    <span>Read</span>
                    <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
