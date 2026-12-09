/**
 * EnhancedSectionLayout.jsx
 * Reusable section component with sophisticated scroll transitions
 * Provides consistent layout, animation, and visual language
 */

import { useRef } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  fadeInUpVariants,
  EASING,
  containerStaggerVariants,
} from "@/components/site/MotionVariants";

/**
 * EnhancedSection
 * Flexible section wrapper with scroll-based animations
 */
export function EnhancedSection({
  children,
  className = "",
  id = "",
  dark = false,
  fullWidth = false,
  parallax = false,
  parallaxOffset = 50,
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = parallax
    ? useTransform(scrollYProgress, [0, 1], [parallaxOffset, -parallaxOffset])
    : 0;

  return (
    <section
      ref={ref}
      id={id}
      className={`${
        dark ? "bg-[#0B0B0D] text-[#F7F5F2]" : "bg-[#F7F5F2] text-[#0B0B0D]"
      } ${className}`}
      data-testid={`enhanced-section-${id}`}
    >
      <motion.div
        style={parallax ? { y } : {}}
        className={fullWidth ? "" : "px-6 md:px-12 lg:px-24 py-24 md:py-32 lg:py-40"}
      >
        {children}
      </motion.div>
    </section>
  );
}

/**
 * EnhancedSectionHeader
 * Consistent section heading with architectural line accents
 */
export function EnhancedSectionHeader({
  overline = "",
  title = "",
  subtitle = "",
  align = "left",
  maxWidth = "max-w-3xl",
}) {
  return (
    <motion.div
      variants={containerStaggerVariants(0.12)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      className={`mb-12 ${align === "center" ? "text-center" : ""} ${maxWidth}`}
    >
      {/* Overline with accent */}
      {overline && (
        <motion.div
          variants={fadeInUpVariants}
          className="mb-4 flex items-center gap-3"
        >
          <motion.span
            initial={{ scaleX: 0, originX: 0 }}
            whileInView={{ scaleX: 1 }}
            transition={{ duration: 0.8, ease: EASING.smooth }}
            className="block h-px w-6 bg-[#C9A86A]"
            viewport={{ once: true }}
          />
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#C9A86A]">
            {overline}
          </span>
        </motion.div>
      )}

      {/* Main title */}
      {title && (
        <motion.h2
          variants={fadeInUpVariants}
          className="font-serif text-4xl font-light leading-tight tracking-tight md:text-5xl lg:text-6xl"
        >
          {title}
        </motion.h2>
      )}

      {/* Subtitle with em styling */}
      {subtitle && (
        <motion.p
          variants={fadeInUpVariants}
          className="mt-6 text-base leading-relaxed opacity-80 md:text-lg"
        >
          {subtitle}
        </motion.p>
      )}
    </motion.div>
  );
}

/**
 * EnhancedSectionGrid
 * Responsive grid with staggered animations
 */
export function EnhancedSectionGrid({
  children,
  cols = 1,
  mdCols = 2,
  lgCols = 3,
  gap = 6,
  stagger = true,
}) {
  const gridColsClass = {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
    12: "grid-cols-12",
  };

  const mdColsClass = {
    1: "md:grid-cols-1",
    2: "md:grid-cols-2",
    3: "md:grid-cols-3",
    4: "md:grid-cols-4",
    12: "md:grid-cols-12",
  };

  const lgColsClass = {
    1: "lg:grid-cols-1",
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
    12: "lg:grid-cols-12",
  };

  const gapClass = {
    4: "gap-4",
    6: "gap-6",
    8: "gap-8",
    10: "gap-10",
    12: "gap-12",
  };

  return (
    <motion.div
      variants={
        stagger
          ? containerStaggerVariants(0.1)
          : { hidden: { opacity: 0 }, visible: { opacity: 1 } }
      }
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      className={`grid ${gridColsClass[cols]} ${mdColsClass[mdCols]} ${lgColsClass[lgCols]} ${gapClass[gap]}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * EnhancedSectionDivider
 * Architectural divider with optional text
 */
export function EnhancedSectionDivider({ text = "", className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      transition={{ duration: 0.8, ease: EASING.smooth }}
      viewport={{ once: true }}
      className={`my-12 flex items-center gap-4 ${className}`}
    >
      <div className="h-px flex-1 bg-[#0B0B0D]/10" />
      {text && (
        <span className="text-[10px] uppercase tracking-[0.2em] text-[#6D4C41] opacity-60">
          {text}
        </span>
      )}
      <div className="h-px flex-1 bg-[#0B0B0D]/10" />
    </motion.div>
  );
}

/**
 * EnhancedImageReveal
 * Image with progressive reveal animation and parallax
 */
export function EnhancedImageReveal({
  src,
  alt = "",
  parallax = true,
  rounded = false,
  className = "",
  aspectRatio = "4/5",
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 20%"],
  });

  const imageY = parallax
    ? useTransform(scrollYProgress, [0, 1], [40, -40])
    : 0;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      viewport={{ once: true }}
      className={`overflow-hidden bg-[#E6E0D8] ${className}`}
      style={{ aspectRatio }}
    >
      <motion.div style={parallax ? { y: imageY } : {}}>
        <motion.img
          src={src}
          alt={alt}
          className={`h-full w-full object-cover ${rounded ? "rounded-sm" : ""}`}
          loading="lazy"
          initial={{ scale: 1.08, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: EASING.smooth }}
          viewport={{ once: true }}
        />
      </motion.div>
    </motion.div>
  );
}

/**
 * EnhancedStatistic
 * Animated counter with label
 */
export function EnhancedStatistic({
  value = "0",
  label = "",
  suffix = "",
  delay = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      viewport={{ once: true }}
    >
      <div className="text-[10px] uppercase tracking-[0.2em] text-[#6D4C41] mb-2">
        {label}
      </div>
      <div className="font-serif text-4xl font-light tracking-tight md:text-5xl">
        {value}
        {suffix}
      </div>
    </motion.div>
  );
}

/**
 * EnhancedCTA
 * Styled call-to-action button with hover effects
 */
export function EnhancedCTA({
  children,
  variant = "primary",
  className = "",
  onClick,
  disabled = false,
}) {
  const baseClasses =
    "inline-flex items-center gap-3 transition-all duration-300 uppercase tracking-[0.22em] text-[11px] font-medium";

  const variants = {
    primary:
      "bg-[#0B0B0D] text-[#F7F5F2] hover:-translate-y-1 hover:shadow-[0_18px_60px_rgba(0,0,0,0.24)]",
    secondary:
      "border border-[#0B0B0D]/30 text-[#0B0B0D] hover:-translate-y-1 hover:border-[#C9A86A] hover:text-[#C9A86A]",
    accent:
      "bg-[#C9A86A] text-[#0B0B0D] hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(201,168,106,0.2)]",
  };

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`${baseClasses} ${variants[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
}

export default {
  EnhancedSection,
  EnhancedSectionHeader,
  EnhancedSectionGrid,
  EnhancedSectionDivider,
  EnhancedImageReveal,
  EnhancedStatistic,
  EnhancedCTA,
};
