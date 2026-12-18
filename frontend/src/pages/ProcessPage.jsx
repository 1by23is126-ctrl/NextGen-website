import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { ArchitecturalMask, ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";
import BeforeAfter from "@/components/site/BeforeAfter";
import ResponsivePicture from "@/components/site/ResponsiveImage";
import { optimizeImageUrl } from "@/lib/utils";

const STEPS = [
  {
    n: "01",
    duration: "Weeks 1 – 3",
    t: "Discovery",
    d: "We spend three weeks understanding how you live before we draw anything. We will ask about your morning routine, your favourite room in any house, and the dealbreakers nobody else has thought to ask about.",
    img: "/assets/projects/shilpa-vijay-residence/04-foyer-entrance-elevator.jpg",
  },
  {
    n: "02",
    duration: "Weeks 3 – 6",
    t: "Concept",
    d: "A single direction, drawn deeply. We do not present three mood boards as a portfolio. We commit to one architectural idea and defend it.",
    img: "/assets/projects/prasad-residence/01-living-lounge-fluted-screen.jpg",
  },
  {
    n: "03",
    duration: "Weeks 6 – 12",
    t: "Design Development",
    d: "Every joint, every section, every finish — drawn, sampled, signed off. Material samples reviewed in our studio, lighting mocked up, furniture proportioned.",
    img: "/assets/projects/prasad-residence/04-brass-fluted-glass-partition.jpg",
  },
  {
    n: "04",
    duration: "Weeks 10 – 16",
    t: "Procurement",
    d: "Materials and furnishings curated and ordered from our studio. Lead times protected, stone slabs inspected, and workshop fabrication verified pre-dispatch.",
    img: "/assets/projects/shilpa-vijay-residence/05-kitchen-greige-elevation.jpg",
  },
  {
    n: "05",
    duration: "Weeks 14 – 24",
    t: "Execution",
    d: "Our site team manages every trade — masonry, joinery, electrical, plumbing, and plaster. You receive structured weekly photographic progress.",
    img: "/assets/projects/prasad-residence/05-formal-dining-coffered-ceiling.jpg",
  },
  {
    n: "06",
    duration: "Final Week",
    t: "Styling & Handover",
    d: "We style the home for you — textiles, books, throws, art, and evening light calibration. You move into a resolved home, not a construction site.",
    img: "/assets/projects/shilpa-vijay-residence/08-upper-lounge-study-nook.jpg",
  },
];

export default function ProcessPage() {
  return (
    <div data-testid="process-page" className="ngi-page-shell bg-[#FCFBF8]">
      <PageMeta
        title="Our Process"
        description="Six unhurried architectural stages from initial discovery and material selection to site execution and final styling."
      />

      <section className="ngi-page-hero border-b border-[#8C713B]/25 bg-[#FCFBF8]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Process
          </div>
          <h1 className="ngi-page-title max-w-4xl">
            <RevealText text="Six stages." immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">Unhurried by design.</em>
          </h1>
          <p className="mt-8 max-w-2xl ngi-page-body">
            We have refined this process across two hundred and forty projects. It is the architecture behind the architecture.
          </p>
        </FadeIn>
      </section>

      <section className="ngi-container py-16 md:py-24 border-b border-[#D7C7AE]">
        <FadeIn className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-4">
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />Spatial Transformation
            </div>
            <h2 className="ngi-section-heading">Drag to compare shell to finished room.</h2>
            <p className="mt-4 text-sm md:text-base text-[#5E4F3D] leading-relaxed">
              Every detail — from concealed HVAC grilles to hand-rubbed lime plaster — is resolved in drawings before site work begins.
            </p>
          </div>
          <div className="lg:col-span-8">
            <ArchitecturalMask>
              <BeforeAfter
                before={optimizeImageUrl("/assets/projects/shilpa-vijay-residence/03-living-dining-vista.jpg", 1400, 80)}
                after={optimizeImageUrl("/assets/projects/shilpa-vijay-residence/01-living-pavilion-staircase.jpg", 1400, 80)}
                labelBefore="Spatial Framing"
                labelAfter="Completed Living Pavilion"
                altBefore="Shilpa Vijay's Residence open-plan living and dining spatial framing"
                altAfter="Completed NextGen Interiors living pavilion at Shilpa Vijay's Residence"
              />
            </ArchitecturalMask>
          </div>
        </FadeIn>
      </section>

      <section className="ngi-container py-20 md:py-28">
        <div className="space-y-24 md:space-y-36">
          {STEPS.map((s, i) => (
            <div key={s.n} className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className={`md:col-span-6 ${i % 2 === 1 ? "md:order-2" : ""}`}>
                <ArchitecturalMask className="aspect-[16/10] bg-[#EFE6D6] overflow-hidden">
                  <div className="ngi-image-zoom w-full h-full">
                    <ResponsivePicture
                      src={s.img}
                      alt={`${s.t} — NextGen Interiors studio stage ${s.n}`}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      width={1200}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                </ArchitecturalMask>
              </div>
              <FadeIn delay={0.08} className={`md:col-span-5 ${i % 2 === 1 ? "md:col-start-1" : "md:col-start-8"}`}>
                <div className="flex items-center justify-between border-b border-[#8C713B]/30 pb-4 mb-6">
                  <span className="ngi-page-label text-[#735929]">{s.duration}</span>
                  <span className="font-serif text-5xl md:text-6xl text-[#735929] font-light leading-none">
                    {s.n}
                  </span>
                </div>
                <h2 className="font-serif text-3xl md:text-5xl font-light mb-5 text-[#241E18]">{s.t}</h2>
                <p className="text-base md:text-lg leading-relaxed text-[#5E4F3D] max-w-md">{s.d}</p>
              </FadeIn>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#10100F] text-[#E8E2D5] border-t border-[#8C713B]/30">
        <FadeIn className="ngi-container py-20 md:py-24 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <div className="ngi-overline mb-3 text-[#E4C991]">
              <ArchitecturalRule />Start Your Brief
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-light text-[#FCFBF8] max-w-xl">
              Ready to walk through your project?
            </h2>
          </div>
          <Link to="/consultation" className="magnetic ngi-button-accent gap-3 shrink-0">
            <span>Book a Consultation</span>
            <ArrowUpRight size={15} />
          </Link>
        </FadeIn>
      </section>
    </div>
  );
}
