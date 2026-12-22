import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import {
  ArchitecturalMask,
  ArchitecturalRule,
  CountUp,
  FadeIn,
  ParallaxImage,
  RevealText,
  StaggerGrid,
  StaggerItem,
} from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import { STUDIO_STATS } from "@/data/catalog";
import ResponsivePicture from "@/components/site/ResponsiveImage";

const TEAM = [
  {
    name: "Aanya Rao",
    role: "Founder & Principal Architect",
    img: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800",
  },
  {
    name: "Rohan Iyer",
    role: "Design Director",
    img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800",
  },
  {
    name: "Maya Bhattacharya",
    role: "Head of Materials",
    img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=800",
  },
  {
    name: "Karan Pillai",
    role: "Studio Manager",
    img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800",
  },
];

const PRINCIPLES = [
  {
    n: "01",
    t: "Restraint",
    d: "We subtract until what remains is irreducible. Restraint is the editorial discipline behind every room we have built.",
  },
  {
    n: "02",
    t: "Material literacy",
    d: "We know our way around stone, wood, plaster, fabric, brass and the people who work them. Specification is not a catalogue choice.",
  },
  {
    n: "03",
    t: "Light first",
    d: "We brief a lighting plan before we draw a furniture plan. Light is the room; furniture is its punctuation.",
  },
  {
    n: "04",
    t: "Time as a tool",
    d: "Good interiors are unhurried. We will tell you when a schedule is unrealistic, and we will protect the timeline once we sign it.",
  },
];

export default function AboutPage() {
  return (
    <div data-testid="about-page" className="ngi-page-shell bg-[#FCFBF8] text-[#241E18]">
      <PageMeta
        title="About the Studio"
        description="Founded in Bengaluru in 2013, NextGen Interiors is a thirteen-person interior architecture practice working across India."
      />

      {/* 1. MY TEAM (Leadership) — Top of Studio Page */}
      <section data-testid="studio-team-section" className="ngi-container pt-12 pb-16 md:pt-18 md:pb-24 lg:pt-20 lg:pb-28">
        <FadeIn className="mb-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule immediate />My Team &middot; Leadership
            </div>
            <h1 className="ngi-section-heading text-[#10100F]">A studio of thirteen.</h1>
          </div>
          <p className="text-sm md:text-base text-[#5E4F3D] max-w-md leading-relaxed">
            Every project is led directly by our principal architects and senior directors from initial brief through final styling.
          </p>
        </FadeIn>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
          {TEAM.map((m, i) => (
            <div key={m.name} className={i % 2 === 1 ? "lg:mt-8" : ""}>
              <ArchitecturalMask immediate delay={i * 0.06} className="aspect-[3/4] bg-[#EFE6D6] overflow-hidden">
                <div className="ngi-image-zoom w-full h-full">
                  <ResponsivePicture
                    src={m.img}
                    alt={`${m.name}, ${m.role}`}
                    width={800}
                    height={1067}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="w-full h-full object-cover md:grayscale md:hover:grayscale-0 transition-all duration-700"
                    loading={i < 2 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </div>
              </ArchitecturalMask>
              <FadeIn delay={i * 0.06}>
                <h2 className="mt-4 font-serif text-xl md:text-2xl font-normal text-[#10100F]">{m.name}</h2>
                <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#735929] mt-1">
                  {m.role}
                </div>
              </FadeIn>
            </div>
          ))}
        </div>
      </section>

      {/* 2. TOTAL NUMBER OF WORKS BAR — Practice Figures on Deep Black */}
      <section data-testid="studio-stats-bar" className="bg-[#10100F] text-[#E8E2D5] border-y border-[#8C713B]/30">
        <div className="ngi-container py-20 md:py-24 grid grid-cols-2 md:grid-cols-4 gap-10">
          {[
            { n: STUDIO_STATS.projects_completed, s: "+", l: "Projects Completed" },
            { n: STUDIO_STATS.years_experience, s: "+", l: "Years in Practice" },
            { n: STUDIO_STATS.cities, s: "", l: "Cities Across India" },
            { n: STUDIO_STATS.team_members, s: "", l: "People in Studio" },
          ].map((s, i) => (
            <FadeIn key={s.l} delay={i * 0.06}>
              <div className="font-serif text-5xl md:text-6xl font-light text-[#E4C991]">
                <CountUp to={s.n} suffix={s.s} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#E8E2D5]/80 mt-3">
                {s.l}
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Editorial Header on Warm Ivory */}
      <section className="bg-[#E8E2D5] border-b border-[#8C713B]/25">
        <div className="ngi-container pt-12 pb-16 md:pt-18 md:pb-24 lg:pt-20 lg:pb-28">
          <FadeIn>
            <div className="ngi-overline mb-6 text-[#735929]">
              <ArchitecturalRule />The Studio
            </div>
            <h2 className="ngi-page-title max-w-5xl text-[#10100F]">
              <RevealText text="A small studio in Bengaluru, working" delay={0.08} />{" "}
              <em className="text-[#735929]">unhurriedly</em>, across India.
            </h2>
          </FadeIn>
        </div>
      </section>

      {/* Asymmetric Architectural Storytelling */}
      <section className="ngi-container py-16 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-7">
            <ArchitecturalMask immediate className="bg-[#EFE6D6] overflow-hidden">
              <ParallaxImage
                src="/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg"
                alt="NextGen Interiors — Shilpa Vijay's Residence living and dining architecture"
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="aspect-[16/10]"
                loading="eager"
              />
            </ArchitecturalMask>
          </div>

          <FadeIn className="lg:col-span-5 lg:pt-6 space-y-6" delay={0.12}>
            <div className="ngi-meta text-[#735929]">Practice Overview &middot; Est. 2013</div>
            <p className="ngi-page-body text-[#241E18]/90">
              NextGen Interiors is a thirteen-person practice founded in 2013. We work on residential and commercial interior architecture — homes, offices, and hospitality spaces — for clients who care about how a room feels at 7 a.m.
            </p>
            <p className="ngi-page-body">
              We are not stylists. We are interior architects, which is to say we draw every joint, specify every finish, and stand on site every week until the work is finished.
            </p>
            <div className="pt-5 border-t border-[#8C713B]/30 flex flex-wrap items-center gap-6">
              <Link
                to="/portfolio"
                className="ngi-link-underline inline-flex items-center min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.2em] text-[#10100F] hover:text-[#735929]"
              >
                Explore Work &rarr;
              </Link>
              <Link
                to="/process"
                className="ngi-link-underline inline-flex items-center min-h-[44px] text-[11px] font-semibold uppercase tracking-[0.2em] text-[#735929] hover:text-[#10100F]"
              >
                Our Process &rarr;
              </Link>
            </div>
          </FadeIn>
        </div>

        {/* Offset Studio Atmosphere Companion Photograph */}
        <div className="mt-14 md:mt-20 grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
          <FadeIn className="md:col-span-5 md:col-start-2 order-2 md:order-1 pb-2" delay={0.08}>
            <p className="font-serif text-xl md:text-2xl font-light leading-relaxed text-[#241E18]">
              “Every project begins with material samples on our drafting table — timber, lime plaster, raw stone, and linen studied in natural daylight before a drawing is issued.”
            </p>
          </FadeIn>
          <div className="md:col-span-5 md:col-start-8 order-1 md:order-2">
            <ArchitecturalMask delay={0.12} className="bg-[#EFE6D6] overflow-hidden">
              <ParallaxImage
                src="/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg"
                alt="NextGen Interiors bespoke brass and fluted glass architectural partition"
                sizes="(max-width: 768px) 100vw, 42vw"
                className="aspect-[4/3]"
                loading="lazy"
              />
            </ArchitecturalMask>
          </div>
        </div>
      </section>

      {/* Four Principles — Asymmetric Editorial Ledger */}
      <section className="bg-[#E8E2D5]/75 border-y border-[#8C713B]/25">
        <div className="ngi-container ngi-section grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <FadeIn className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="ngi-overline mb-4 text-[#735929]">
              <ArchitecturalRule />Four Principles
            </div>
            <h2 className="ngi-section-heading text-[#10100F]">
              <RevealText text="What guides every drawing." />
            </h2>
          </FadeIn>

          <StaggerGrid className="lg:col-span-7 lg:col-start-6 divide-y divide-[#8C713B]/30 border-t border-b border-[#8C713B]/30" stagger={0.08}>
            {PRINCIPLES.map((p) => (
              <StaggerItem key={p.n} className="py-8 md:py-10 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-baseline">
                <div className="sm:col-span-2 font-serif text-3xl md:text-4xl text-[#735929] font-light">{p.n}</div>
                <div className="sm:col-span-10">
                  <h3 className="font-serif text-2xl md:text-3xl font-light mb-3 text-[#10100F]">{p.t}</h3>
                  <p className="text-[#5E4F3D] leading-relaxed max-w-xl">{p.d}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="ngi-section ngi-container text-center">
        <FadeIn>
          <div className="ngi-overline mb-4 inline-flex items-center text-[#735929]">
            <ArchitecturalRule />Work With Us
          </div>
          <h2 className="ngi-section-heading max-w-3xl mx-auto text-[#10100F]">
            Have a residence or commercial space in mind?
          </h2>
          <Link to="/consultation" data-testid="about-cta" className="magnetic inline-flex mt-10 ngi-button-primary gap-3">
            <span>Book a Consultation</span>
            <ArrowUpRight size={15} />
          </Link>
        </FadeIn>
      </section>
    </div>
  );
}
