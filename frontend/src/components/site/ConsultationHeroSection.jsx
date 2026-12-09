/**
 * ConsultationHeroSection.jsx
 * Emotional closing experience with blueprint transformation
 * Creates a memorable moment at the consultation journey's beginning
 */

import { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  fadeInVariants,
  textRevealVariants,
  EASING,
  blurInVariants,
} from "@/components/site/MotionVariants";

// Blueprint SVG with animated drawing lines
function BlueprintAnimation() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="gridDots" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="0" cy="0" r="1" fill="rgba(201,168,106,0.15)" />
        </pattern>
      </defs>

      {/* Grid background */}
      <rect width="1200" height="800" fill="url(#gridDots)" opacity="0.3" />

      {/* Architectural framework - lines evolving into a space */}
      <motion.g>
        {/* Main rectangle (wall outline) */}
        <motion.rect
          x="150"
          y="150"
          width="900"
          height="500"
          fill="none"
          stroke="rgba(201,168,106,0.3)"
          strokeWidth="2"
          initial={{ opacity: 0, strokeDashoffset: 2800 }}
          animate={{ opacity: 1, strokeDashoffset: 0 }}
          transition={{ duration: 2.2, delay: 0.2, ease: EASING.smooth }}
          strokeDasharray="2800"
        />

        {/* Interior divider lines */}
        <motion.line
          x1="150"
          y1="400"
          x2="1050"
          y2="400"
          stroke="rgba(201,168,106,0.2)"
          strokeWidth="1"
          initial={{ opacity: 0, strokeDashoffset: 900 }}
          animate={{ opacity: 1, strokeDashoffset: 0 }}
          transition={{ duration: 1.8, delay: 0.8, ease: EASING.smooth }}
          strokeDasharray="900"
        />

        {/* Window indicator */}
        <motion.rect
          x="200"
          y="155"
          width="200"
          height="150"
          fill="none"
          stroke="rgba(201,168,106,0.25)"
          strokeWidth="1.5"
          initial={{ opacity: 0, pathLength: 0 }}
          animate={{ opacity: 1, pathLength: 1 }}
          transition={{ duration: 1.6, delay: 1.3, ease: EASING.smooth }}
        />

        {/* Door indication */}
        <motion.path
          d="M 900 400 A 60 60 0 0 0 840 400"
          fill="none"
          stroke="rgba(201,168,106,0.2)"
          strokeWidth="1"
          initial={{ opacity: 0, pathLength: 0 }}
          animate={{ opacity: 1, pathLength: 1 }}
          transition={{ duration: 1.4, delay: 1.6, ease: EASING.smooth }}
        />

        {/* Dimension lines */}
        <motion.line
          x1="120"
          y1="150"
          x2="120"
          y2="650"
          stroke="rgba(201,168,106,0.15)"
          strokeWidth="0.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 2, ease: EASING.smooth }}
        />

        {/* Material indication zones (subtle) */}
        <motion.line
          x1="350"
          y1="650"
          x2="550"
          y2="650"
          stroke="rgba(201,168,106,0.2)"
          strokeWidth="2"
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 1.2, delay: 2.2, ease: EASING.smooth }}
        />

        {/* Evolution overlay - soft gradient forming the "completed" version */}
        <motion.defs>
          <motion.linearGradient
            id="evolutionGradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
            initial={{ stopColor: "rgba(212, 197, 180, 0)" }}
            animate={{ stopColor: "rgba(212, 197, 180, 0.1)" }}
            transition={{ duration: 2, delay: 2.8 }}
          >
            <stop offset="0%" stopColor="rgba(201,168,106,0)" />
            <stop offset="100%" stopColor="rgba(201,168,106,0.15)" />
          </motion.linearGradient>
        </motion.defs>

        <motion.rect
          x="150"
          y="150"
          width="900"
          height="500"
          fill="url(#evolutionGradient)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.8, delay: 2.6 }}
        />
      </motion.g>
    </svg>
  );
}

export default function ConsultationHeroSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);

  return (
    <section
      ref={ref}
      className="relative h-screen min-h-[600px] max-h-screen overflow-hidden bg-[#0B0B0D]"
      data-testid="consultation-hero"
    >
      {/* Blueprint background animation */}
      <motion.div
        className="absolute inset-0 opacity-40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ duration: 1.2 }}
      >
        <BlueprintAnimation />
      </motion.div>

      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0D]/20 via-transparent to-[#0B0B0D]/60" />

      {/* Content */}
      <motion.div
        style={{ opacity, y }}
        className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center md:px-12 lg:px-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6, ease: EASING.smooth }}
          className="mb-6 flex items-center justify-center gap-3"
        >
          <motion.span
            initial={{ scaleX: 0, originX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.8, ease: EASING.smooth }}
            className="block h-px w-6 bg-[#C9A86A]"
          />
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#C9A86A]">
            Book a Consultation
          </span>
          <motion.span
            initial={{ scaleX: 0, originX: 1 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.9, ease: EASING.smooth }}
            className="block h-px w-6 bg-[#C9A86A]"
          />
        </motion.div>

        {/* Main heading */}
        <motion.h1
          className="max-w-4xl font-serif text-5xl font-light leading-[1.05] tracking-tight text-[#F7F5F2] md:text-6xl lg:text-7xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 1 }}
        >
          <motion.span
            variants={textRevealVariants}
            initial="initial"
            animate="animate"
            transition={{ duration: 1, delay: 1.2, ease: EASING.smooth }}
            className="block"
          >
            Every extraordinary space
          </motion.span>
          <motion.span
            className="italic text-[#C9A86A]"
            variants={textRevealVariants}
            initial="initial"
            animate="animate"
            transition={{ duration: 1, delay: 1.45, ease: EASING.smooth }}
          >
            begins with a conversation.
          </motion.span>
        </motion.h1>

        {/* Subheading */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.7, ease: EASING.smooth }}
          className="mt-8 max-w-2xl text-base leading-8 text-[#F7F5F2]/76 md:text-lg"
        >
          Ninety minutes. No presentations. No sales. Just an honest exploration
          of your space, your needs, and how we might create something
          beautiful together.
        </motion.p>

        {/* CTA Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.9, ease: EASING.smooth }}
          className="mt-10"
        >
          <Link
            to="/consultation"
            data-testid="consultation-hero-cta"
            className="group inline-flex items-center gap-3 border border-[#F7F5F2]/30 px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#F7F5F2] transition-all duration-300 hover:-translate-y-1 hover:border-[#C9A86A] hover:bg-[#C9A86A] hover:text-[#0B0B0D] hover:shadow-[0_18px_60px_rgba(201,168,106,0.2)]"
          >
            Schedule Now <ArrowUpRight size={16} />
          </Link>
        </motion.div>

        {/* Benefits below CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 2.2 }}
          className="mt-16 grid grid-cols-3 gap-8 md:gap-12"
        >
          {[
            ["90 mins", "In-depth exploration"],
            ["No cost", "Completely free"],
            ["Direct", "With architects"],
          ].map(([label, desc], i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 2.3 + i * 0.08 }}
              className="text-center"
            >
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#C9A86A]">
                {label}
              </div>
              <div className="mt-1 text-xs text-[#F7F5F2]/60">{desc}</div>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 2.6 }}
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="h-6 w-px bg-gradient-to-b from-[#F7F5F2] to-[#F7F5F2]/20"
        />
      </motion.div>
    </section>
  );
}
