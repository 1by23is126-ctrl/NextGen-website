import { memo, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { EASING } from "@/lib/animationConfig";
import { ArchitecturalRule, RevealText } from "@/components/site/Motion";

const PROCESS_STEPS = [
  {
    number: "01",
    eyebrow: "Discovery",
    title: "Understand the brief",
    duration: "Weeks 1 – 3",
    description:
      "We map daily routines, spatial priorities, natural light, and site constraints before drawing a single line.",
    supportingInfo: ["Site & light survey", "Lifestyle audit", "Budget & schedule"],
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=80",
  },
  {
    number: "02",
    eyebrow: "Spatial Planning",
    title: "Organize the layout",
    duration: "Weeks 3 – 6",
    description:
      "Circulation, room proportions, and sightlines are resolved structurally before surface finishes are considered.",
    supportingInfo: ["Circulation flow", "Room adjacencies", "Functional zoning"],
    image: "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1400&q=80",
  },
  {
    number: "03",
    eyebrow: "Material Direction",
    title: "Set the design language",
    duration: "Weeks 6 – 9",
    description:
      "Stone, timber, plaster, and lighting atmosphere are curated together in our Bengaluru material library.",
    supportingInfo: ["Tactile sample boards", "Lighting brief", "Architectural tone"],
    image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
  },
  {
    number: "04",
    eyebrow: "Technical Development",
    title: "Refine the details",
    duration: "Weeks 9 – 14",
    description:
      "Every joinery junction, MEP clash, and custom furniture section is drafted into buildable working drawings.",
    supportingInfo: ["Joinery shop drawings", "Reflected ceiling plans", "BOQ precision"],
    image: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1400&q=80",
  },
  {
    number: "05",
    eyebrow: "Site Execution",
    title: "Coordinate delivery",
    duration: "Weeks 14 – 24",
    description:
      "Procurement, workshop fabrication, and weekly senior-architect site supervision keep execution disciplined.",
    supportingInfo: ["Vendor procurement", "Quality tolerances", "Weekly photo logs"],
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1400&q=80",
  },
  {
    number: "06",
    eyebrow: "Handover",
    title: "Prepare the final reveal",
    duration: "Final Week",
    description:
      "Soft furnishings, art placement, and evening light calibration complete the home for unhurried living.",
    supportingInfo: ["Final styling", "Snag resolution", "5-year aftercare"],
    image: "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg?auto=compress&cs=tinysrgb&w=1400",
  },
];

const BlueprintToReality = memo(function BlueprintToReality() {
  const sectionRef = useRef(null);
  const stepRefs = useRef([]);
  const [activeStep, setActiveStep] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.25,
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const bounded = Math.min(0.995, Math.max(0, latest));
    const nextStep = Math.min(
      PROCESS_STEPS.length - 1,
      Math.max(0, Math.floor(bounded * PROCESS_STEPS.length)),
    );
    setActiveStep((prev) => (prev === nextStep ? prev : nextStep));
  });

  useEffect(() => {
    let frameId = 0;

    const updateActiveStep = () => {
      frameId = 0;
      const viewportAnchor = window.innerHeight * 0.5;
      let nextStep = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      stepRefs.current.forEach((stepRef, index) => {
        if (!stepRef) return;
        const rect = stepRef.getBoundingClientRect();
        const stepCenter = rect.top + rect.height / 2;
        const distance = Math.abs(stepCenter - viewportAnchor);
        if (distance < closestDistance) {
          closestDistance = distance;
          nextStep = index;
        }
      });

      setActiveStep((prev) => (prev === nextStep ? prev : nextStep));
    };

    const requestUpdate = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(updateActiveStep);
    };

    updateActiveStep();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  const activeProcessStep = PROCESS_STEPS[activeStep] ?? PROCESS_STEPS[0];

  const scrollToStep = (index) => {
    const el = stepRefs.current[index];
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? "auto" : "smooth", block: "center" });
    }
    setActiveStep(index);
  };

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#F5EFE6] text-[#241E18] border-y border-[#D7C7AE]"
      data-testid="blueprint-to-reality"
    >
      <div className="ngi-container py-20 md:py-28 lg:py-32">
        <div className="mb-14 lg:mb-20 grid gap-8 lg:grid-cols-12 lg:items-end border-b border-[#D7C7AE] pb-12">
          <div className="lg:col-span-6">
            <div className="ngi-overline mb-4">
              <ArchitecturalRule />How We Work
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-light leading-[1.08] tracking-tight text-[#241E18]">
              <RevealText text="From raw shell to lived-in quietness." />
            </h2>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 flex flex-col sm:flex-row lg:flex-col items-start justify-between gap-6">
            <p className="text-sm md:text-base leading-relaxed text-[#5E4F3D]">
              Six sequential stages protect both design integrity and delivery timelines—whether for a private residence or a commercial flagship.
            </p>
            <Link
              to="/process"
              className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] ngi-link-underline hover:text-[#241E18]"
            >
              <span>Explore full studio process</span>
              <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Architectural Print Viewport (Light Museum Mat) */}
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-28">
              <div className="border border-[#D7C7AE] bg-[#FFFFFF] rounded-[2px] overflow-hidden shadow-[0_18px_46px_rgba(36,30,24,0.06)]">
                <div className="p-2.5 bg-[#FFFFFF]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFE6D6]">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.img
                        key={activeProcessStep.number}
                        src={activeProcessStep.image}
                        alt={`${activeProcessStep.eyebrow}: ${activeProcessStep.title}`}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0.25, clipPath: "inset(8% 0% 0% 0%)", scale: 1.06 }
                        }
                        animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.2 }}
                        transition={{ duration: 0.6, ease: EASING.ARCHITECTURAL }}
                        className="absolute inset-0 h-full w-full object-cover will-change-transform"
                        loading="lazy"
                        decoding="async"
                      />
                    </AnimatePresence>

                    {/* Architectural corner drafting registration marks in Gold */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 800 500"
                      className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
                      preserveAspectRatio="none"
                    >
                      <motion.path
                        key={`cad-${activeProcessStep.number}`}
                        d="M 24 56 L 24 24 L 56 24 M 744 24 L 776 24 L 776 56 M 24 444 L 24 476 L 56 476 M 744 476 L 776 476 L 776 444"
                        fill="none"
                        stroke="#E4C991"
                        strokeWidth="1.5"
                        initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.75, ease: EASING.ARCHITECTURAL }}
                      />
                    </svg>

                    <div className="absolute inset-0 bg-gradient-to-t from-[#241E18]/45 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute top-4 left-4 bg-[#FCFBF8]/92 border border-[#D7C7AE] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7A5415] backdrop-blur-sm">
                      Stage {activeProcessStep.number} / 0{PROCESS_STEPS.length}
                    </div>
                    <div className="absolute top-4 right-4 bg-[#FCFBF8]/92 border border-[#D7C7AE] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#241E18] backdrop-blur-sm">
                      {activeProcessStep.duration}
                    </div>
                  </div>
                </div>

                {/* Progress hairline in Dark Burnished Gold */}
                <div className="h-[2px] w-full bg-[#EFE6D6]" aria-hidden="true">
                  <motion.div
                    className="h-full origin-left bg-[#7A5415]"
                    style={{ scaleX: smoothProgress }}
                  />
                </div>

                {/* Clean caption area below image */}
                <div className="p-6 md:p-8 bg-[#FFFFFF]" aria-live="polite">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProcessStep.number}
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.32, ease: EASING.ARCHITECTURAL }}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-4">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7438]">
                            {activeProcessStep.eyebrow}
                          </div>
                          <h3 className="mt-2 font-serif text-2xl md:text-3xl font-light text-[#241E18]">
                            {activeProcessStep.title}
                          </h3>
                        </div>
                        <span className="font-serif text-3xl font-light text-[#7A5415]">
                          {activeProcessStep.number}
                        </span>
                      </div>
                      <p className="mt-3 text-sm md:text-base leading-relaxed text-[#5E4F3D] max-w-xl">
                        {activeProcessStep.description}
                      </p>
                      <div className="mt-5 pt-5 border-t border-[#EFE6D6] flex flex-wrap gap-2.5">
                        {activeProcessStep.supportingInfo.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-medium tracking-[0.18em] uppercase text-[#5E4F3D] bg-[#FCFBF8] border border-[#D7C7AE] px-3 py-1.5 rounded-[2px]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          {/* Right Scrollable Stage Rail */}
          <div className="lg:col-span-5 space-y-5 lg:space-y-7">
            {PROCESS_STEPS.map((step, index) => {
              const isActive = index === activeStep;
              return (
                <article
                  key={step.number}
                  ref={(node) => {
                    stepRefs.current[index] = node;
                  }}
                  data-step-index={index}
                  onClick={() => scrollToStep(index)}
                  className={`cursor-pointer border rounded-[2px] p-6 md:p-8 transition-all duration-300 lg:min-h-[240px] flex flex-col justify-between ${
                    isActive
                      ? "border-[#7A5415] bg-[#FFFFFF] shadow-[0_14px_34px_rgba(36,30,24,0.06)]"
                      : "border-[#D7C7AE] bg-[#FCFBF8]/75 hover:border-[#9A7438]"
                  }`}
                  aria-labelledby={`process-step-${step.number}`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A7438]">
                      {step.eyebrow} &middot; {step.duration}
                    </span>
                    <span
                      className={`font-serif text-3xl font-light transition-colors ${
                        isActive ? "text-[#7A5415]" : "text-[#C8A46A]/65"
                      }`}
                    >
                      {step.number}
                    </span>
                  </div>
                  <div className="mt-6">
                    <h3
                      id={`process-step-${step.number}`}
                      className="font-serif text-2xl md:text-3xl font-light text-[#241E18]"
                    >
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#5E4F3D]">
                      {step.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});

export default BlueprintToReality;
