/**
 * CinematicHero.jsx
 * Cinematic architectural hero with progressive reveal
 * Blueprint lines → architecture → light → materials → typography
 */

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  fadeInVariants,
  textRevealVariants,
  EASING,
  imageRevealVariants,
} from "@/components/site/MotionVariants";

const HERO_IMAGES = [
  "https://images.pexels.com/photos/20418771/pexels-photo-20418771.jpeg",
  "https://images.pexels.com/photos/13201479/pexels-photo-13201479.jpeg",
  "https://images.pexels.com/photos/34538288/pexels-photo-34538288.jpeg",
];



export default function CinematicHero() {
  const ref = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  // Parallax effects
  const y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, 1.18]);
  const opacity = useTransform(scrollYProgress, [0, 0.82], [1, 0]);

  // Auto-rotate hero images
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      ref={ref}
      className="relative h-screen min-h-[700px] max-h-screen overflow-hidden bg-[#0B0B0D]"
      data-testid="cinematic-hero"
    >
      {/* Image layer with parallax */}
      <motion.div style={{ scale, y }} className="absolute inset-0 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.img
            key={HERO_IMAGES[activeSlide]}
            src={HERO_IMAGES[activeSlide]}
            alt="Architectural interior space"
            className="absolute inset-0 h-full w-full object-cover"
            variants={imageRevealVariants}
            initial="initial"
            animate="animate"
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.4, ease: "easeInOut" } }}
          />
        </AnimatePresence>

        {/* Radial gradient accent (warm light from top-left) */}
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2, delay: 0.4 }}
          style={{
            background:
              "radial-gradient(circle at 18% 32%, rgba(201,168,106,0.16), transparent 42%), linear-gradient(90deg, rgba(11,11,13,0.88), rgba(11,11,13,0.48) 50%, rgba(11,11,13,0.24)), linear-gradient(180deg, rgba(11,11,13,0.2), rgba(11,11,13,0.85))",
          }}
        />
      </motion.div>

      {/* Content layer */}
      <motion.div
        style={{ opacity }}
        className="relative z-20 flex h-full flex-col justify-end pb-20 px-6 md:pb-28 md:px-12 lg:px-24"
      >
        <div className="max-w-5xl">
          {/* Overline accent */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8, ease: EASING.smooth }}
            className="mb-6 flex items-center gap-3 text-[#C9A86A]"
          >
            <motion.span
              initial={{ scaleX: 0, originX: 0 }}
              animate={{ scaleX: 1, originX: 0 }}
              transition={{ duration: 0.8, delay: 1, ease: EASING.smooth }}
              className="block h-px w-6 bg-[#C9A86A]"
            />
            <span className="text-[10px] uppercase tracking-[0.2em]">
              Interior architecture, crafted in Bengaluru
            </span>
          </motion.div>

          {/* Main heading with word reveals */}
          <motion.h1
            className="font-serif text-5xl font-light leading-[0.95] tracking-tight text-[#F7F5F2] md:text-7xl lg:text-[96px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.2 }}
          >
            <motion.span
              variants={textRevealVariants}
              initial="initial"
              animate="animate"
              transition={{ duration: 1, delay: 1.35, ease: EASING.smooth }}
              className="block"
            >
              Spaces composed
            </motion.span>
            <motion.span
              className="italic text-[#C9A86A]"
              variants={textRevealVariants}
              initial="initial"
              animate="animate"
              transition={{ duration: 1, delay: 1.6, ease: EASING.smooth }}
            >
              for a quieter
            </motion.span>
            <motion.span
              variants={textRevealVariants}
              initial="initial"
              animate="animate"
              transition={{ duration: 1, delay: 1.85, ease: EASING.smooth }}
              className="block"
            >
              kind of luxury.
            </motion.span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 2.1, ease: EASING.smooth }}
            className="mt-8 max-w-2xl text-base leading-8 text-[#F7F5F2]/76 md:text-lg"
          >
            We design homes, hospitality spaces, and work environments with
            architectural restraint, tactile materials, and the calm confidence
            of details resolved properly.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 2.3, ease: EASING.smooth }}
            className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:gap-6"
          >
            {/* Primary CTA */}
            <Link
              to="/consultation"
              data-testid="hero-primary-cta"
              className="group relative inline-flex items-center gap-3 bg-[#F7F5F2] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#0B0B0D] shadow-[0_18px_60px_rgba(0,0,0,0.24)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#C9A86A] hover:shadow-[0_24px_80px_rgba(201,168,106,0.2)]"
            >
              Book a Consultation <ArrowUpRight size={16} />
            </Link>

            {/* Secondary CTA */}
            <Link
              to="/portfolio"
              data-testid="hero-secondary-cta"
              className="group inline-flex items-center gap-3 border border-[#F7F5F2]/40 px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#F7F5F2] transition-all duration-300 hover:-translate-y-1 hover:border-[#C9A86A] hover:text-[#C9A86A] hover:shadow-[0_12px_40px_rgba(201,168,106,0.1)]"
            >
              View Portfolio
              <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 2.6, ease: EASING.smooth }}
        className="absolute bottom-8 right-8 z-20 flex flex-col items-center gap-3 md:right-12"
      >
        <span className="text-[9px] uppercase tracking-[0.3em] text-[#F7F5F2]/60">
          Scroll to explore
        </span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="h-6 w-px bg-gradient-to-b from-[#F7F5F2] to-[#F7F5F2]/20"
        />
      </motion.div>

      {/* Image counter (optional, for carousel awareness) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 2.8 }}
        className="absolute bottom-8 left-8 z-20 text-[10px] uppercase tracking-[0.2em] text-[#F7F5F2]/50 md:left-12"
      >
        <span>{String(activeSlide + 1).padStart(2, "0")}</span>
        <span className="mx-2 opacity-30">/</span>
        <span>{String(HERO_IMAGES.length).padStart(2, "0")}</span>
      </motion.div>
    </section>
  );
}
