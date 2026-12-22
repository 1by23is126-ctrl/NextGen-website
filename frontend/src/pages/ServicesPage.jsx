import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import { SERVICES } from "@/data/services";
import ResponsivePicture from "@/components/site/ResponsiveImage";

export default function ServicesPage() {
  const leadDisciplines = SERVICES.slice(0, 4);
  const catalogueDisciplines = SERVICES.slice(4);

  return (
    <div data-testid="services-page" className="ngi-page-shell bg-[#FCFBF8] text-[#241E18]">
      <PageMeta
        title="Services"
        description="Ten interior architecture disciplines under one studio: residential interiors, commercial spaces, modular kitchens, custom furniture, and turnkey delivery."
      />

      {/* Editorial Opening */}
      <section className="border-b border-[#8C713B]/25 bg-[#FCFBF8]">
        <div className="ngi-container pt-12 pb-16 md:pt-18 md:pb-24 lg:pt-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <FadeIn className="lg:col-span-8">
            <div className="ngi-overline mb-6 text-[#735929]">
              <ArchitecturalRule immediate />Services
            </div>
            <h1 className="ngi-page-title max-w-4xl text-[#10100F]">
              <RevealText text="Ten disciplines," immediate delay={0.08} />{" "}
              <em className="text-[#735929]">one studio</em>, one standard.
            </h1>
          </FadeIn>
          <FadeIn className="lg:col-span-4" delay={0.14}>
            <p className="ngi-page-body">
              We design and execute residential and commercial interiors under a single contract. Explore a specific discipline below — or speak with us about a brief that spans several.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Primary Disciplines — Alternating Asymmetric Feature Spreads */}
      <section className="bg-[#E8E2D5]/65 border-b border-[#8C713B]/25">
        <div className="ngi-container py-16 md:py-24 space-y-20 md:space-y-28">
          {leadDisciplines.map((s, i) => {
            const isReversed = i % 2 === 1;
            const num = String(i + 1).padStart(2, "0");

            return (
              <FadeIn
                key={s.slug}
                delay={0.05}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center border-t border-[#8C713B]/25 pt-12 md:pt-14 first:border-t-0 first:pt-0"
              >
                <div className={`lg:col-span-7 ${isReversed ? "lg:order-2" : ""}`}>
                  <Link
                    to={`/services/${s.slug}`}
                    className="group block focus-visible:outline-none"
                    data-testid={`service-card-${s.slug}`}
                    aria-label={`${s.title} — Explore discipline`}
                  >
                    <ArchitecturalMask delay={0.06} className="aspect-[16/10] bg-[#EFE6D6] overflow-hidden">
                      <div className="ngi-image-zoom w-full h-full">
                        <ResponsivePicture
                          src={s.image}
                          alt={s.title}
                          sizes="(max-width: 1024px) 100vw, 58vw"
                          className="w-full h-full object-cover"
                          loading={i === 0 ? "eager" : "lazy"}
                          decoding="async"
                        />
                      </div>
                    </ArchitecturalMask>
                  </Link>
                </div>

                <div className={`lg:col-span-5 ${isReversed ? "lg:order-1 lg:pr-4" : "lg:pl-4"}`}>
                  <div className="ngi-meta mb-3 text-[#735929]">{num} &middot; Core Practice</div>
                  <Link
                    to={`/services/${s.slug}`}
                    className="group inline-block focus-visible:outline-none"
                  >
                    <h2 className="font-serif text-3xl sm:text-4xl md:text-[2.65rem] font-light leading-[1.1] text-[#10100F] group-hover:text-[#735929] transition-colors duration-300">
                      {s.title}
                    </h2>
                  </Link>
                  <p className="mt-4 text-base md:text-[17px] leading-relaxed text-[#241E18]/85 max-w-md">
                    {s.short}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#5E4F3D] max-w-md">
                    {s.overview}
                  </p>

                  <div className="mt-7 pt-5 border-t border-[#8C713B]/25 flex flex-wrap items-center gap-6">
                    <Link
                      to={`/services/${s.slug}`}
                      className="inline-flex items-center gap-2 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.22em] text-[#10100F] hover:text-[#735929] ngi-link-underline"
                    >
                      <span>Explore Discipline</span>
                      <ArrowUpRight size={14} className="text-[#735929]" />
                    </Link>
                    <Link
                      to={`/consultation?service=${encodeURIComponent(s.title)}`}
                      className="inline-flex items-center gap-2 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.22em] text-[#735929] hover:text-[#10100F] ngi-link-underline"
                    >
                      <span>Enquire</span>
                    </Link>
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </section>

      {/* Specialised Architectural Catalogue Index (05–10) */}
      <section className="ngi-container py-20 md:py-28">
        <FadeIn className="mb-12 md:mb-16 max-w-2xl">
          <div className="ngi-overline mb-4 text-[#735929]">
            <ArchitecturalRule />Specialised Disciplines
          </div>
          <h2 className="ngi-section-heading text-[#10100F]">
            From private sleeping quarters to turnkey delivery.
          </h2>
        </FadeIn>

        <div className="divide-y divide-[#8C713B]/30 border-y border-[#8C713B]/30">
          {catalogueDisciplines.map((s, idx) => {
            const num = String(idx + 5).padStart(2, "0");
            return (
              <FadeIn key={s.slug} delay={(idx % 3) * 0.04}>
                <Link
                  to={`/services/${s.slug}`}
                  data-testid={`service-card-${s.slug}`}
                  className="group grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center py-8 md:py-10 transition-colors hover:bg-[#EFE6D6]/45 md:px-4 -mx-0 md:-mx-4"
                >
                  <div className="md:col-span-1 font-serif text-2xl md:text-3xl font-light text-[#735929]">
                    {num}
                  </div>
                  <div className="md:col-span-3">
                    <ArchitecturalMask className="aspect-[16/10] bg-[#EFE6D6] overflow-hidden">
                      <div className="ngi-image-zoom w-full h-full">
                        <ResponsivePicture
                          src={s.image}
                          alt={s.title}
                          sizes="(max-width: 768px) 100vw, 25vw"
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </ArchitecturalMask>
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="font-serif text-2xl md:text-3xl font-light text-[#10100F] group-hover:text-[#735929] transition-colors">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#5E4F3D] leading-relaxed">{s.short}</p>
                  </div>
                  <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-4 min-h-[44px]">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#735929] group-hover:text-[#10100F] transition-colors">
                      View Scope &amp; Process
                    </span>
                    <ArrowUpRight
                      size={18}
                      className="shrink-0 text-[#735929] group-hover:text-[#10100F] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
                    />
                  </div>
                </Link>
              </FadeIn>
            );
          })}
        </div>
      </section>

      {/* Deep Black Architectural Closing Enquiry Band */}
      <section className="bg-[#10100F] text-[#E8E2D5] border-t border-[#8C713B]/30">
        <div className="ngi-container py-20 md:py-28 flex flex-col md:flex-row md:items-end justify-between gap-10">
          <FadeIn>
            <div className="ngi-overline mb-4 text-[#E4C991]">
              <ArchitecturalRule />Turnkey &amp; Bespoke
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-light text-[#FCFBF8] max-w-2xl leading-[1.1]">
              Not sure which scope fits your project?
            </h2>
          </FadeIn>
          <FadeIn delay={0.08}>
            <Link to="/consultation" className="magnetic ngi-button-accent gap-3 shrink-0">
              <span>Book a Consultation</span>
              <ArrowUpRight size={15} />
            </Link>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
