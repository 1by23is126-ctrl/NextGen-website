import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Quote } from "lucide-react";
import { api } from "@/lib/api";
import { FadeIn, RevealText } from "@/components/site/Motion";
import CinematicHero from "@/components/site/CinematicHero";
import MaterialsExperience from "@/components/site/MaterialsExperience";
import BlueprintToReality from "@/components/site/BlueprintToReality";
import BeforeAfter from "@/components/site/BeforeAfter";
import { SERVICES } from "@/data/services";

const FALLBACK_PROJECTS = [
  {
    slug: "residency-hsr",
    title: "Residency HSR",
    category: "Residential",
    location: "Bengaluru",
    year: "2025",
    cover_image: "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg",
  },
  {
    slug: "marine-drive-sanctuary",
    title: "Marine Drive Sanctuary",
    category: "Apartment",
    location: "Mumbai",
    year: "2024",
    cover_image: "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg",
  },
  {
    slug: "design-atelier",
    title: "Design Atelier",
    category: "Commercial",
    location: "Pune",
    year: "2024",
    cover_image: "https://images.pexels.com/photos/13219418/pexels-photo-13219418.jpeg",
  },
];

function FeaturedProjects({ projects }) {
  const displayProjects = projects.length ? projects : FALLBACK_PROJECTS;

  return (
    <section className="ngi-section ngi-container" data-testid="home-featured">
      <FadeIn className="mb-16 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-4 ngi-overline"><span className="ngi-rule" />Selected Works</div>
          <h2 className="max-w-2xl font-serif text-4xl font-light leading-tight tracking-tight md:text-5xl lg:text-6xl">
            Immersive interiors with the discipline of architecture.
          </h2>
        </div>
        <Link to="/portfolio" className="text-sm uppercase tracking-wider text-[#0B0B0D] ngi-link-underline">
          All projects
        </Link>
      </FadeIn>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
        {displayProjects.slice(0, 3).map((p, i) => (
          <FadeIn
            key={p.slug}
            delay={i * 0.1}
            className={i === 0 ? "md:col-span-7 md:row-span-2" : i === 1 ? "md:col-span-5 md:mt-24" : "md:col-span-7 md:col-start-6 md:-mt-12"}
          >
            <Link to={`/portfolio/${p.slug}`} className="group block">
              <div className="ngi-image-zoom relative aspect-[4/5] overflow-hidden bg-[#E6E0D8]">
                <img src={p.cover_image} alt={p.title} className="h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/70 via-[#0B0B0D]/10 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-[#F7F5F2] md:p-8">
                  <div className="mb-3 text-[10px] uppercase tracking-[0.22em] text-[#C9A86A]">{p.category} / {p.location} / {p.year}</div>
                  <div className="flex items-end justify-between gap-4">
                    <h3 className="font-serif text-3xl font-light md:text-4xl">{p.title}</h3>
                    <ArrowUpRight size={22} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                </div>
              </div>
            </Link>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function MeetTheStudio() {
  return (
    <section className="bg-[#E6E0D8]/40" data-testid="home-studio">
      <div className="grid grid-cols-1 items-center gap-12 ngi-container ngi-section md:grid-cols-12">
        <FadeIn className="md:col-span-5">
          <div className="aspect-[4/5] overflow-hidden border border-[#0B0B0D]/10">
            <img src="https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg" alt="Studio workspace" className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" loading="lazy" />
          </div>
        </FadeIn>
        <FadeIn className="md:col-span-6 md:col-start-7" delay={0.1}>
          <div className="mb-4 ngi-overline"><span className="ngi-rule" />Who We Are</div>
          <h2 className="mb-8 font-serif text-4xl font-light leading-snug tracking-tight md:text-5xl lg:text-6xl">
            Thirteen people, one obsession: <em className="text-[#6D4C41]">considered interiors.</em>
          </h2>
          <p className="mb-10 text-base leading-relaxed text-[#0B0B0D]/80 md:text-lg">
            NextGen Interiors designs residential and commercial spaces across India. Our work is guided by proportion, daylight, material honesty, and the belief that a room should feel inevitable rather than decorated.
          </p>
          <div className="space-y-5">
            {[
              ["Design-Led", "Senior architects guide each project from first sketch to final handover."],
              ["Material First", "Finishes are reviewed under daylight and lamplight, never only from a catalogue."],
              ["Built to Age", "Our aftercare programme helps every project settle beautifully over time."],
            ].map(([label, text]) => (
              <div key={label} className="flex gap-4 border-t border-[#0B0B0D]/10 pt-4">
                <div className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.22em] text-[#C9A86A]">{label}</div>
                <p className="text-sm text-[#0B0B0D]/70">{text}</p>
              </div>
            ))}
          </div>
          <Link to="/about" className="mt-10 inline-flex items-center gap-2 text-sm uppercase tracking-wider text-[#0B0B0D] transition-colors hover:text-[#C9A86A] ngi-link-underline">
            Learn more <ArrowUpRight size={15} />
          </Link>
        </FadeIn>
      </div>
    </section>
  );
}

function ServicesOverview() {
  const premiumServices = [
    SERVICES[0],
    SERVICES[1],
    { ...SERVICES[2], slug: "turnkey-solutions", title: "Turnkey Solutions", short: "Complete project management from concept to handover." },
    SERVICES[7],
  ].filter(Boolean);

  return (
    <section className="ngi-section ngi-container" data-testid="home-services">
      <FadeIn className="mb-16">
        <div className="mb-4 ngi-overline"><span className="ngi-rule" />Design Philosophy</div>
        <h2 className="max-w-3xl font-serif text-4xl font-light leading-tight tracking-tight md:text-5xl lg:text-6xl">
          Quiet restraint, precise execution, and materials chosen to age with grace.
        </h2>
      </FadeIn>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
        {premiumServices.map((s, i) => (
          <FadeIn key={s.slug} delay={i * 0.08}>
            <Link to={`/services/${s.slug}`} className="group block">
              <div className="relative overflow-hidden border border-[#0B0B0D]/10 bg-[#F7F5F2] transition-all duration-500 hover:-translate-y-1 hover:border-[#C9A86A]/45 hover:shadow-[0_28px_90px_rgba(11,11,13,0.10)]">
                <div className="relative h-64 overflow-hidden bg-[#E6E0D8] md:h-80">
                  <img src={s.image} alt={s.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/42 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                </div>
                <div className="p-8">
                  <div className="mb-3 text-[10px] uppercase tracking-[0.22em] text-[#C9A86A]">Service</div>
                  <h3 className="mb-3 font-serif text-2xl font-light transition-colors duration-300 group-hover:text-[#6D4C41] md:text-3xl">{s.title}</h3>
                  <p className="mb-6 text-sm leading-relaxed text-[#0B0B0D]/70">{s.short}</p>
                  <div className="flex items-center gap-3 text-sm uppercase tracking-wider text-[#0B0B0D] transition-colors duration-300 group-hover:text-[#C9A86A]">
                    <span>Explore</span>
                    <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                </div>
              </div>
            </Link>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function BeforeAfterStory() {
  return (
    <section className="bg-[#0B0B0D] text-[#F7F5F2]" data-testid="home-before-after">
      <div className="grid grid-cols-1 items-center gap-12 ngi-container ngi-section lg:grid-cols-12">
        <FadeIn className="lg:col-span-4">
          <div className="mb-4 text-[#C9A86A] ngi-overline"><span className="ngi-rule" />Before / After</div>
          <h2 className="font-serif text-4xl font-light leading-tight tracking-tight md:text-5xl">
            The transformation should feel effortless. The work behind it never is.
          </h2>
          <p className="mt-6 text-base leading-8 text-[#F7F5F2]/70">
            Drag the handle to compare the raw volume with the finished atmosphere: warmer light, calmer lines, better storage, and a room that finally knows what it wants to be.
          </p>
        </FadeIn>
        <FadeIn className="lg:col-span-7 lg:col-start-6" delay={0.12}>
          <BeforeAfter
            before="https://images.pexels.com/photos/6045287/pexels-photo-6045287.jpeg"
            after="https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg"
            labelBefore="Existing"
            labelAfter="Completed"
          />
        </FadeIn>
      </div>
    </section>
  );
}

function Testimonials() {
  const testimonials = [
    ["They listened more than they spoke. The result is a home that feels like us, only more composed.", "Aarav & Ishita Menon", "Homeowners / Bengaluru", "Residency HSR", "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg"],
    ["Every evening the apartment seems to exhale. That is the design.", "Karan Shroff", "Homeowner / Mumbai", "Marine Drive Sanctuary", "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg"],
    ["Our team writes better proposals here. That is not a metaphor.", "Studio Principal", "Creative Studio / Pune", "Design Atelier", "https://images.pexels.com/photos/13219418/pexels-photo-13219418.jpeg"],
    ["The room does half the hospitality for us.", "Founders, Terra", "Restaurant / Goa", "Terra Restaurant", "https://images.unsplash.com/photo-1517299033323-8f60b40141f1?w=1200"],
  ];

  return (
    <section className="ngi-section ngi-container" data-testid="home-testimonials">
      <FadeIn className="mb-16">
        <div className="mb-4 ngi-overline"><span className="ngi-rule" />From Our Clients</div>
        <h2 className="max-w-3xl font-serif text-4xl font-light leading-tight tracking-tight md:text-5xl lg:text-6xl">
          Words from the people we have designed for.
        </h2>
      </FadeIn>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-12">
        {testimonials.map(([quote, author, role, projectName, projectImage], i) => (
          <FadeIn key={author} delay={i * 0.08}>
            <div className="group overflow-hidden border border-[#0B0B0D]/10 transition-all duration-500 hover:-translate-y-1 hover:border-[#C9A86A]/35 hover:shadow-[0_28px_90px_rgba(11,11,13,0.10)]">
              <div className="relative h-48 overflow-hidden bg-[#E6E0D8]">
                <img src={projectImage} alt={projectName} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/60 via-[#0B0B0D]/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-[10px] uppercase tracking-[0.22em] text-[#C9A86A]">{projectName}</div>
              </div>
              <div className="bg-[#F7F5F2] p-8">
                <Quote size={24} className="mb-6 text-[#C9A86A]" strokeWidth={1.2} />
                <p className="mb-8 font-serif text-lg leading-relaxed text-[#0B0B0D] md:text-xl">"{quote}"</p>
                <div className="border-t border-[#0B0B0D]/10 pt-6">
                  <div className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#0B0B0D]">{author}</div>
                  <div className="mt-1 text-xs text-[#0B0B0D]/60">{role}</div>
                </div>
              </div>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function ConsultationCTA() {
  return (
    <section className="ngi-section ngi-container" data-testid="home-cta">
      <FadeIn className="relative bg-[#0B0B0D] px-8 py-20 text-[#F7F5F2] ngi-grain md:px-16 md:py-28 lg:px-24 lg:py-32">
        <div className="mb-6 text-[#C9A86A] ngi-overline"><span className="ngi-rule" />Consultation</div>
        <h2 className="max-w-4xl font-serif text-5xl font-light leading-[1.05] tracking-tight md:text-6xl lg:text-7xl">
          Tell us about the space you are imagining.
        </h2>
        <p className="mt-8 max-w-xl text-base leading-relaxed text-[#F7F5F2]/70 md:text-lg">
          Ninety minutes, in our studio or yours. No sales theatre, just an honest conversation with the people who will design your space.
        </p>
        <Link
          to="/consultation"
          data-testid="home-cta-book"
          className="magnetic mt-12 inline-flex items-center gap-3 bg-[#C9A86A] px-10 py-5 text-[11px] uppercase tracking-[0.22em] text-[#0B0B0D] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#F7F5F2]"
        >
          Book Your Consultation <ArrowUpRight size={16} />
        </Link>
      </FadeIn>
    </section>
  );
}

export default function HomePage() {
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    api.get("/projects", { params: { featured: true } }).then(({ data }) => setProjects(data)).catch(() => {});
  }, []);

  return (
    <div data-testid="home-page">
      <CinematicHero />
      <MeetTheStudio />
      <ServicesOverview />
      <BlueprintToReality />
      <MaterialsExperience />
      <FeaturedProjects projects={projects} />
      <BeforeAfterStory />
      <Testimonials />
      <ConsultationCTA />
    </div>
  );
}
