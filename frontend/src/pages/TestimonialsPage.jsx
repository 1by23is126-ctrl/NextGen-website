import { Link } from "react-router-dom";
import { Quote, ArrowUpRight } from "lucide-react";
import { ArchitecturalRule, FadeIn, RevealText, StaggerGrid, StaggerItem } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import { FALLBACK_PROJECTS } from "@/data/catalog";

const EXISTING_SLUGS = new Set(FALLBACK_PROJECTS.map((p) => p.slug));

const TESTIMONIALS = [
  {
    quote: "They listened more than they spoke. The result is a home that feels like us — only more composed.",
    author: "Aarav & Ishita Menon",
    role: "Homeowners · Bengaluru",
    project: "Obsidian Villa",
    slug: "obsidian-villa-bengaluru",
  },
  {
    quote: "Every evening the apartment seems to exhale. That is the design.",
    author: "Karan Shroff",
    role: "Homeowner · Mumbai",
    project: "Linden Apartment",
    slug: "linden-apartment-mumbai",
  },
  {
    quote: "Our team writes better proposals here. That is not a metaphor.",
    author: "Studio Principal",
    role: "Atelier · Pune",
    project: "Atelier Office",
    slug: "atelier-office-pune",
  },
  {
    quote: "The room does half the hospitality for us.",
    author: "Founders, Terra",
    role: "Restaurant · Goa",
    project: "Terra Goa",
    slug: "terra-restaurant-goa",
  },
  {
    quote: "I cook more. That is the highest compliment I can give.",
    author: "Meera Kapoor",
    role: "Homeowner · New Delhi",
    project: "Ivory Kitchen",
    slug: "ivory-kitchen-delhi",
  },
  {
    quote: "I sleep differently here.",
    author: "Resident",
    role: "Homeowner · Hyderabad",
    project: "Noir Bedroom",
    slug: "noir-bedroom-hyderabad",
  },
];

export default function TestimonialsPage() {
  return (
    <div data-testid="testimonials-page" className="ngi-page-shell bg-[#FCFBF8]">
      <PageMeta
        title="Client Stories"
        description="Reflections from homeowners, founders, and studio partners who inhabit NextGen Interiors spaces across India."
      />

      <section className="ngi-page-hero border-b border-[#8C713B]/25 bg-[#FCFBF8]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Said About the Studio
          </div>
          <h1 className="ngi-page-title max-w-4xl">
            <RevealText text="From the people we have" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">worked for</em>.
          </h1>
        </FadeIn>
      </section>

      <section className="ngi-container py-16 md:py-24">
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12" stagger={0.08}>
          {TESTIMONIALS.map((t, i) => (
            <StaggerItem
              key={t.slug}
              className={`border-t border-[#D7C7AE] pt-8 flex flex-col justify-between ${
                i % 2 === 1 ? "md:mt-16" : ""
              }`}
            >
              <div>
                <Quote size={30} className="text-[#7A5415] mb-6" strokeWidth={1.2} />
                <p className="font-serif text-2xl md:text-3xl font-light leading-snug text-[#241E18]">
                  “{t.quote}”
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-[#D7C7AE] flex items-end justify-between gap-4">
                <div>
                  <div className="ngi-page-label text-[#241E18]">{t.author}</div>
                  <div className="text-xs text-[#6E604F] mt-1">{t.role}</div>
                </div>
                <Link
                  to={EXISTING_SLUGS.has(t.slug) ? `/portfolio/${t.slug}` : "/portfolio"}
                  className="group inline-flex items-center gap-1.5 min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.2em] text-[#735929] hover:text-[#10100F] shrink-0"
                >
                  <span className="ngi-link-underline">{t.project}</span>
                  <ArrowUpRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      <section className="bg-[#E8E2D5]/75 border-t border-[#8C713B]/25">
        <FadeIn className="ngi-container py-16 md:py-24 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <div className="ngi-overline mb-3 text-[#735929]">
              <ArchitecturalRule />Start Your Project
            </div>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-[#10100F] max-w-xl">
              Curious what working together feels like?
            </h2>
          </div>
          <Link to="/consultation" className="magnetic ngi-button-primary gap-3 shrink-0">
            <span>Book Consultation</span>
            <ArrowUpRight size={15} />
          </Link>
        </FadeIn>
      </section>
    </div>
  );
}
