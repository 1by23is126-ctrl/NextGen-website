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
import { optimizeImageUrl } from "@/lib/utils";
import { STUDIO_STATS } from "@/data/catalog";

const TEAM = [
  {
    name: "Aanya Rao",
    role: "Founder & Principal Architect",
    img: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600",
  },
  {
    name: "Rohan Iyer",
    role: "Design Director",
    img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600",
  },
  {
    name: "Maya Bhattacharya",
    role: "Head of Materials",
    img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=600",
  },
  {
    name: "Karan Pillai",
    role: "Studio Manager",
    img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600",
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
    <div data-testid="about-page" className="pt-20 md:pt-24">
      <PageMeta
        title="About the Studio"
        description="Founded in Bengaluru in 2013, NextGen Interiors is a thirteen-person interior architecture practice working across India."
      />

      <section className="ngi-page-hero border-b border-[#D7C7AE] bg-[#FFFFFF]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />The Studio
          </div>
          <h1 className="ngi-page-title max-w-5xl">
            <RevealText text="A small studio in Bengaluru, working" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">unhurriedly</em>, across India.
          </h1>
        </FadeIn>
      </section>

      <section className="ngi-container py-16 md:py-24 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-end">
        <div className="md:col-span-7">
          <div className="ngi-gallery-frame">
            <ArchitecturalMask immediate className="bg-[#EFE6D6]">
              <ParallaxImage
                src={optimizeImageUrl("https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg", 1400, 82)}
                alt="NextGen Interiors Bengaluru studio residential architecture"
                className="aspect-[16/10]"
                loading="eager"
              />
            </ArchitecturalMask>
          </div>
        </div>
        <FadeIn className="md:col-span-5 space-y-6" delay={0.12}>
          <div className="ngi-page-label text-[#9A7438]">Practice Overview &middot; Est. 2013</div>
          <p className="ngi-page-body">
            NextGen Interiors is a thirteen-person practice founded in 2013. We work on residential and commercial interior architecture — homes, offices, and hospitality spaces — for clients who care about how a room feels at 7am.
          </p>
          <p className="ngi-page-body">
            We are not stylists. We are interior architects, which is to say we draw every joint, specify every finish, and stand on site every week until the work is finished.
          </p>
          <div className="pt-4 border-t border-[#D7C7AE] flex flex-wrap gap-6">
            <Link to="/portfolio" className="ngi-link-underline text-[11px] font-semibold uppercase tracking-[0.2em] text-[#241E18] hover:text-[#7A5415]">
              Explore Work &rarr;
            </Link>
            <Link to="/process" className="ngi-link-underline text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5415] hover:text-[#241E18]">
              Our Process &rarr;
            </Link>
          </div>
        </FadeIn>
      </section>

      <section className="bg-[#F5EFE6] border-y border-[#D7C7AE]">
        <div className="ngi-container ngi-section">
          <FadeIn className="mb-14 max-w-2xl">
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />Four Principles
            </div>
            <h2 className="ngi-section-heading">
              <RevealText text="What guides every drawing." />
            </h2>
          </FadeIn>
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12" stagger={0.08}>
            {PRINCIPLES.map((p) => (
              <StaggerItem key={p.n} className="border-t border-[#D7C7AE] pt-7">
                <div className="font-serif text-4xl md:text-5xl text-[#7A5415] font-light mb-3">{p.n}</div>
                <h3 className="font-serif text-2xl md:text-3xl font-light mb-3 text-[#241E18]">{p.t}</h3>
                <p className="text-[#5E4F3D] leading-relaxed">{p.d}</p>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      <section className="ngi-section ngi-container">
        <FadeIn className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />Leadership
            </div>
            <h2 className="ngi-section-heading">A studio of thirteen.</h2>
          </div>
          <p className="text-sm text-[#5E4F3D] max-w-md">
            Every project is led directly by our principal architects and senior directors from initial brief through final styling.
          </p>
        </FadeIn>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {TEAM.map((m, i) => (
            <div key={m.name}>
              <div className="ngi-gallery-frame">
                <ArchitecturalMask delay={i * 0.08} className="aspect-[3/4] bg-[#EFE6D6]">
                  <div className="ngi-image-zoom w-full h-full">
                    <img
                      src={optimizeImageUrl(m.img, 700, 80)}
                      alt={`${m.name}, ${m.role}`}
                      className="w-full h-full object-cover grayscale transition-all duration-700 hover:grayscale-0"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </ArchitecturalMask>
              </div>
              <FadeIn delay={i * 0.08}>
                <h3 className="mt-4 font-serif text-xl md:text-2xl font-normal text-[#241E18]">{m.name}</h3>
                <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#9A7438] mt-1">
                  {m.role}
                </div>
              </FadeIn>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#EFE6D6] border-y border-[#D7C7AE] text-[#241E18]">
        <div className="ngi-container py-20 grid grid-cols-2 md:grid-cols-4 gap-10">
          {[
            { n: STUDIO_STATS.projects_completed, s: "+", l: "Projects Completed" },
            { n: STUDIO_STATS.years_experience, s: "+", l: "Years in Practice" },
            { n: STUDIO_STATS.cities, s: "", l: "Cities Across India" },
            { n: STUDIO_STATS.team_members, s: "", l: "People in Studio" },
          ].map((s, i) => (
            <FadeIn key={s.l} delay={i * 0.06}>
              <div className="font-serif text-5xl md:text-6xl font-light text-[#7A5415]">
                <CountUp to={s.n} suffix={s.s} />
              </div>
              <div className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#5E4F3D] mt-3">
                {s.l}
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      <section className="ngi-section ngi-container text-center">
        <FadeIn>
          <div className="ngi-overline mb-4 inline-block">
            <ArchitecturalRule />Work With Us
          </div>
          <h2 className="ngi-section-heading max-w-3xl mx-auto">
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
