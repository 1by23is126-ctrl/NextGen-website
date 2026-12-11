import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import { SERVICES } from "@/data/services";
import { optimizeImageUrl } from "@/lib/utils";

export default function ServicesPage() {
  return (
    <div data-testid="services-page" className="pt-20 md:pt-24">
      <PageMeta
        title="Services"
        description="Ten interior architecture disciplines under one studio: residential interiors, commercial spaces, modular kitchens, custom furniture, and turnkey delivery."
      />

      <section className="ngi-page-hero border-b border-[#D7C7AE] bg-[#FFFFFF]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Services
          </div>
          <h1 className="ngi-page-title max-w-4xl">
            <RevealText text="Ten disciplines," immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">one studio</em>, one standard.
          </h1>
          <p className="mt-8 ngi-page-body max-w-2xl">
            We design and execute residential and commercial interiors under a single contract. Explore a specific discipline below — or speak with us about a brief that spans several.
          </p>
        </FadeIn>
      </section>

      <section className="ngi-container py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-14 md:gap-y-20">
          {SERVICES.map((s, i) => (
            <FadeIn key={s.slug} delay={(i % 2) * 0.06} className={i % 2 === 1 ? "md:mt-16" : ""}>
              <Link to={`/services/${s.slug}`} className="group block" data-testid={`service-card-${s.slug}`}>
                <ArchitecturalMask
                  delay={(i % 2) * 0.08}
                  className="aspect-[4/3] bg-[#EFE6D6] border border-[#D7C7AE] rounded-[2px] mb-5 relative"
                >
                  <div className="ngi-image-zoom relative w-full h-full">
                    <img
                      src={optimizeImageUrl(s.image, 1000, 80)}
                      alt={s.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241E18]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-5">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F7F4EF]">
                        Explore Discipline
                      </span>
                      <ArrowUpRight size={15} className="text-[#E4C991]" />
                    </div>
                  </div>
                </ArchitecturalMask>

                <div className="ngi-page-label mb-2 text-[#7A5415]">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="flex items-start justify-between gap-6">
                  <h2 className="font-serif text-3xl md:text-4xl font-light leading-tight text-[#241E18] group-hover:text-[#7A5415] transition-colors">
                    {s.title}
                  </h2>
                  <ArrowUpRight
                    size={20}
                    className="mt-2 shrink-0 text-[#9A7438] group-hover:text-[#7A5415] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
                  />
                </div>
                <p className="text-[#5E4F3D] mt-3 text-base leading-relaxed max-w-md">{s.short}</p>
              </Link>
            </FadeIn>
          ))}
        </div>
      </section>

      <section className="ngi-container pb-24 md:pb-32">
        <FadeIn className="bg-[#EFE6D6] border border-[#D7C7AE] text-[#241E18] p-10 md:p-16 rounded-[2px] flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <div className="ngi-overline mb-3">
              <ArchitecturalRule />Turnkey &amp; Bespoke
            </div>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-[#241E18] max-w-xl">
              Not sure which scope fits your project?
            </h2>
          </div>
          <Link to="/consultation" className="magnetic ngi-button-primary gap-3 shrink-0">
            <span>Book a Consultation</span>
            <ArrowUpRight size={15} />
          </Link>
        </FadeIn>
      </section>
    </div>
  );
}
