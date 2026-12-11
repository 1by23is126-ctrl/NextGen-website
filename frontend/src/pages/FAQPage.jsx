import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Minus, ArrowUpRight } from "lucide-react";
import { ArchitecturalRule, FadeIn, RevealText } from "@/components/site/Motion";
import PageMeta from "@/components/site/PageMeta";

const FAQS = [
  {
    cat: "Getting started",
    q: "How do we begin working with NextGen?",
    a: "Book a consultation. Your first ninety-minute session is complimentary, either at our Bengaluru studio or over a video call. We will leave you with an honest sense of whether we are the right studio for you.",
  },
  {
    cat: "Getting started",
    q: "What is the minimum project size you take?",
    a: "Residences from approximately 1,800 sq ft and commercial fit-outs from 800 sq ft, though exceptions exist for projects that excite us.",
  },
  {
    cat: "Fees",
    q: "How are your fees structured?",
    a: "Two ways. Design-only briefs are charged as a percentage of the build value. Turnkey briefs are quoted as a single fixed fee that covers design, procurement and execution.",
  },
  {
    cat: "Fees",
    q: "What is a typical residential project cost?",
    a: "Most residential projects fall between ₹2,500 and ₹5,500 per sq ft fully delivered, depending on material specification, custom millwork and brief complexity.",
  },
  {
    cat: "Timeline",
    q: "How long does a full residence take?",
    a: "Six to fourteen months end to end, depending on scope and site. We commit to a date in writing and protect it.",
  },
  {
    cat: "Timeline",
    q: "Can we live in the home during the renovation?",
    a: "Sometimes, with phased work. We will be honest about when it works well and when it doesn't.",
  },
  {
    cat: "Working together",
    q: "Do you work outside Bengaluru?",
    a: "Yes — we have completed projects in fourteen cities across India, with a dedicated site team that travels for the duration of the project.",
  },
  {
    cat: "Working together",
    q: "Will I work with the senior designer who pitched the project?",
    a: "Yes. The lead designer who draws the first sketch will be there for handover. We do not bait-and-switch.",
  },
  {
    cat: "Aftercare",
    q: "Do you offer a warranty?",
    a: "Yes — a five-year remedial visit programme covering settlement, joinery adjustments, hardware and finishes.",
  },
  {
    cat: "Aftercare",
    q: "Can you furnish around an existing collection?",
    a: "Often yes. We will tell you honestly which pieces deserve to stay and which deserve a new home.",
  },
];

export default function FAQPage() {
  const [open, setOpen] = useState(0);
  const [topic, setTopic] = useState("All");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(FAQS.map((f) => f.cat)))],
    [],
  );

  const visibleFaqs = useMemo(
    () => (topic === "All" ? FAQS : FAQS.filter((f) => f.cat === topic)),
    [topic],
  );

  return (
    <div data-testid="faq-page" className="ngi-page-shell bg-[#FCFBF8]">
      <PageMeta
        title="Frequently Asked Questions"
        description="Answers about NextGen Interiors fees, project timelines, minimum project size, pan-India travel, and five-year aftercare."
      />

      <section className="ngi-page-hero border-b border-[#8C713B]/25 bg-[#FCFBF8]">
        <FadeIn>
          <div className="ngi-overline mb-6">
            <ArchitecturalRule immediate />Frequently Asked
          </div>
          <h1 className="ngi-page-title max-w-4xl">
            <RevealText text="The questions we are" immediate delay={0.08} />{" "}
            <em className="text-[#7A5415]">often asked</em>.
          </h1>
        </FadeIn>
      </section>

      <section className="ngi-container py-16 md:py-24 grid grid-cols-1 md:grid-cols-12 gap-12">
        <FadeIn className="md:col-span-3">
          <div className="md:sticky md:top-28">
            <div className="ngi-overline mb-4">
              <span className="ngi-rule" />Topics
            </div>
            <div className="flex flex-wrap md:flex-col gap-2" role="group" aria-label="Filter questions by topic">
              {categories.map((c) => {
                const active = topic === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setTopic(c);
                      setOpen(0);
                    }}
                    aria-pressed={active}
                    className={`text-left text-sm min-h-[44px] inline-flex items-center px-3 md:px-0 transition-colors ${
                      active
                        ? "font-semibold text-[#735929] bg-[#EFE6D6] md:bg-transparent"
                        : "text-[#5E4F3D] hover:text-[#10100F]"
                    }`}
                  >
                    {active ? "— " : ""}
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        </FadeIn>

        <div className="md:col-span-8 md:col-start-5 divide-y divide-[#D7C7AE] border-y border-[#D7C7AE]">
          {visibleFaqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${i}`}
                  data-testid={`faq-${i}`}
                  className="w-full text-left py-7 flex items-start justify-between gap-6"
                >
                  <div className="flex-1">
                    <div className="ngi-page-label mb-2 text-[#735929]">{f.cat}</div>
                    <h2 className="font-serif text-xl md:text-2xl font-light text-[#10100F]">{f.q}</h2>
                  </div>
                  {isOpen ? (
                    <Minus size={18} className="text-[#735929] mt-1 shrink-0" aria-hidden="true" />
                  ) : (
                    <Plus size={18} className="text-[#735929] mt-1 shrink-0" aria-hidden="true" />
                  )}
                </button>
                <div
                  id={`faq-panel-${i}`}
                  className="grid transition-all duration-300 ease-in-out"
                  style={{
                    gridTemplateRows: isOpen ? "1fr" : "0fr",
                    opacity: isOpen ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <p className="pb-7 text-[#5E4F3D] leading-relaxed max-w-2xl">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#E8E2D5]/75 border-t border-[#8C713B]/25">
        <div className="ngi-container py-16 md:py-24 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <div className="ngi-overline mb-3 text-[#735929]">
              <ArchitecturalRule />Still Curious?
            </div>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-[#10100F] max-w-xl">
              A question we haven’t answered?
            </h2>
          </div>
          <Link to="/contact" className="magnetic ngi-button-primary gap-3 shrink-0">
            <span>Write to Us</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
