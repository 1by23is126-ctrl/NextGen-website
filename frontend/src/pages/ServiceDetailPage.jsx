import { useParams, Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowUpRight, Plus, Minus } from "lucide-react";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText, StaggerGrid, StaggerItem } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import { SERVICES } from "@/data/services";
import { FALLBACK_PROJECTS } from "@/data/catalog";
import { api } from "@/lib/api";
import ResponsivePicture from "@/components/site/ResponsiveImage";

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const service = SERVICES.find((s) => s.slug === slug);
  const [openFaq, setOpenFaq] = useState(0);
  const [related, setRelated] = useState(FALLBACK_PROJECTS.slice(0, 3));

  useEffect(() => {
    setOpenFaq(0);
    if (!service) return undefined;
    let active = true;
    api
      .get("/projects")
      .then(({ data }) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setRelated(data.slice(0, 3));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [service]);

  if (!service) {
    return (
      <div className="ngi-container ngi-page-shell pt-32 pb-24 bg-[#FCFBF8]" data-testid="service-not-found">
        <PageMeta title="Service Not Found" />
        <div className="ngi-overline mb-4 text-[#735929]">
          <ArchitecturalRule immediate />404
        </div>
        <h1 className="ngi-page-title max-w-none text-[#10100F]">Service not found.</h1>
        <button type="button" onClick={() => navigate("/services")} className="mt-8 ngi-button-secondary">
          Back to services
        </button>
      </div>
    );
  }

  const formatServiceName = (title) =>
    title.startsWith("3D") ? `3D${title.slice(2).toLowerCase()}` : title.toLowerCase();

  const idx = SERVICES.findIndex((s) => s.slug === slug);
  const next = SERVICES[(idx + 1) % SERVICES.length];

  return (
    <div data-testid="service-detail-page" className="ngi-page-shell bg-[#FCFBF8] text-[#241E18]">
      <PageMeta title={service.title} description={service.overview} />

      <section className="ngi-container pt-8 pb-6">
        <Link
          to="/services"
          className="inline-flex items-center min-h-[44px] text-[11px] font-semibold tracking-[0.22em] uppercase text-[#5E4F3D] ngi-link-underline hover:text-[#735929]"
        >
          &larr; All services
        </Link>
      </section>

      <section className="ngi-container grid grid-cols-1 md:grid-cols-12 gap-10 items-end mb-12 md:mb-16">
        <FadeIn className="md:col-span-7">
          <div className="ngi-overline mb-4 text-[#735929]">
            <ArchitecturalRule immediate />Service &middot; {String(idx + 1).padStart(2, "0")}
          </div>
          <h1 className="ngi-page-title max-w-none text-[#10100F]">
            <RevealText text={service.title} immediate delay={0.1} />
          </h1>
        </FadeIn>
        <FadeIn className="md:col-span-4 md:col-start-9" delay={0.15}>
          <p className="ngi-page-body">{service.short}</p>
        </FadeIn>
      </section>

      <section className="ngi-container mb-20 md:mb-28">
        <ArchitecturalMask immediate className="aspect-[16/9] bg-[#EFE6D6] overflow-hidden">
          <div className="ngi-image-zoom w-full h-full">
            <ResponsivePicture
              src={service.image}
              alt={service.title}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="w-full h-full object-cover"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </ArchitecturalMask>
      </section>

      <section className="ngi-container grid grid-cols-1 md:grid-cols-12 gap-12 mb-20 md:mb-28">
        <FadeIn className="md:col-span-5">
          <div className="ngi-overline mb-4 text-[#735929]">
            <ArchitecturalRule />Overview
          </div>
          <h2 className="ngi-section-heading text-[#10100F]">
            What you get when you work with us on this.
          </h2>
        </FadeIn>
        <FadeIn className="md:col-span-6 md:col-start-7" delay={0.1}>
          <p className="ngi-page-body text-[#241E18]/90">{service.overview}</p>
          <StaggerGrid className="mt-10 divide-y divide-[#8C713B]/30 border-y border-[#8C713B]/30" stagger={0.07}>
            {service.benefits.map((b, i) => (
              <StaggerItem key={b} className="flex items-baseline gap-5 py-4">
                <span className="text-[#735929] font-serif text-xl shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[#241E18] leading-relaxed">{b}</span>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </FadeIn>
      </section>

      <section className="bg-[#E8E2D5]/75 border-y border-[#8C713B]/25">
        <div className="ngi-container ngi-section">
          <FadeIn className="mb-12">
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule />Workflow
            </div>
            <h2 className="ngi-section-heading text-[#10100F]">
              How this discipline moves from brief to handover.
            </h2>
          </FadeIn>
          <StaggerGrid className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6" stagger={0.06}>
            {service.process.map((p, i) => (
              <StaggerItem key={p} className="border-t border-[#8C713B]/40 pt-4">
                <div className="ngi-meta text-[#735929]">Step {String(i + 1).padStart(2, "0")}</div>
                <div className="font-serif text-xl md:text-2xl mt-2 text-[#10100F]">{p}</div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      <section className="ngi-section ngi-container">
        <FadeIn className="mb-12">
          <div className="ngi-overline mb-4 text-[#735929]">
            <ArchitecturalRule />Common Questions
          </div>
          <h2 className="ngi-section-heading text-[#10100F]">
            Questions about {formatServiceName(service.title)}.
          </h2>
        </FadeIn>
        <div className="max-w-3xl border-y border-[#8C713B]/30 divide-y divide-[#8C713B]/30">
          {service.faqs.map((f, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  aria-controls={`service-faq-panel-${i}`}
                  data-testid={`service-faq-${i}`}
                  className="w-full min-h-[56px] flex items-center justify-between py-6 text-left gap-4"
                >
                  <h3 className="font-serif text-xl md:text-2xl font-light text-[#10100F] pr-6">{f.q}</h3>
                  {isOpen ? (
                    <Minus size={18} className="text-[#735929] shrink-0" />
                  ) : (
                    <Plus size={18} className="text-[#735929] shrink-0" />
                  )}
                </button>
                <div
                  id={`service-faq-panel-${i}`}
                  className="grid transition-all duration-300 ease-in-out"
                  style={{
                    gridTemplateRows: isOpen ? "1fr" : "0fr",
                    opacity: isOpen ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <p className="pb-6 text-[#5E4F3D] leading-relaxed">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {related.length > 0 && (
        <section className="ngi-container pb-20 md:pb-28">
          <FadeIn className="mb-12 border-t border-[#8C713B]/25 pt-16">
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule />Related Projects
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-light text-[#10100F]">
              Recently from the studio.
            </h2>
          </FadeIn>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {related.map((p, i) => (
              <Link key={p.slug} to={`/portfolio/${p.slug}`} className="group block">
                <ArchitecturalMask delay={i * 0.08} className="aspect-[4/5] bg-[#EFE6D6] overflow-hidden">
                  <div className="ngi-image-zoom w-full h-full">
                    <ResponsivePicture
                      src={p.cover_image}
                      alt={p.title}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </ArchitecturalMask>
                <div className="ngi-meta mt-4 text-[#735929]">
                  {p.category} &middot; {p.location}
                </div>
                <h3 className="mt-1.5 font-serif text-2xl text-[#10100F] group-hover:text-[#735929] transition-colors">
                  {p.title}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="ngi-container pb-20">
        <Link to={`/services/${next.slug}`} className="group block border-t border-[#8C713B]/30 pt-10 min-h-[44px]">
          <div className="ngi-overline mb-4 text-[#735929]">
            <ArchitecturalRule />Next Service
          </div>
          <div className="flex items-end justify-between gap-4">
            <h3 className="font-serif text-3xl md:text-5xl font-light text-[#10100F] group-hover:text-[#735929] transition-colors">
              {next.title}
            </h3>
            <ArrowUpRight
              size={26}
              className="shrink-0 text-[#735929] group-hover:text-[#10100F] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
            />
          </div>
        </Link>
      </section>

      <section className="bg-[#10100F] text-[#E8E2D5] border-t border-[#8C713B]/30">
        <div className="ngi-container py-20 md:py-24 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <FadeIn>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-[#FCFBF8] max-w-xl leading-[1.15]">
              Have a brief in {formatServiceName(service.title)}? Let’s talk it through.
            </h2>
          </FadeIn>
          <Link to={`/consultation?service=${encodeURIComponent(service.title)}`} className="magnetic ngi-button-accent gap-3 shrink-0">
            <span>Book Consultation</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
