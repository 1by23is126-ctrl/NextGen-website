import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { DURATIONS, EASING, SCROLL_MARGINS, STAGGER } from "../../lib/animationConfig";

/**
 * Editorial scroll-triggered reveal with GPU-composited y + opacity.
 */
export const FadeIn = React.memo(function FadeIn({
  children,
  delay = 0,
  y = 18,
  className = "",
  once = true,
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.14, margin: `${SCROLL_MARGINS.LATE}px` }}
      transition={{
        duration: prefersReducedMotion ? 0.01 : DURATIONS.MEDIUM / 1000,
        ease: EASING.ARCHITECTURAL,
        delay: prefersReducedMotion ? 0 : delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
});

/**
 * Masked architectural word-by-word headline reveal.
 */
export const RevealText = React.memo(function RevealText({
  text,
  className = "",
  delay = 0,
  immediate = false,
}) {
  const words = useMemo(() => text.split(" "), [text]);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: `${SCROLL_MARGINS.LATE}px` });
  const prefersReducedMotion = useReducedMotion();
  const active = immediate || inView;

  return (
    <span ref={ref} className={`inline-block ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden align-bottom mr-[0.25em]">
          <motion.span
            initial={{ y: prefersReducedMotion ? "0%" : "112%", opacity: prefersReducedMotion ? 1 : 0.2 }}
            animate={
              active
                ? { y: "0%", opacity: 1 }
                : { y: prefersReducedMotion ? "0%" : "112%", opacity: prefersReducedMotion ? 1 : 0.2 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.01 : DURATIONS.MEDIUM / 1000,
              ease: EASING.ARCHITECTURAL,
              delay: prefersReducedMotion ? 0 : delay + i * STAGGER.TIGHT,
            }}
            className="inline-block will-change-transform"
          >
            {w}
          </motion.span>
        </span>
      ))}
    </span>
  );
});

/**
 * Architectural image curtain reveal: smooth clip-path wipe paired with subtle scale settle.
 */
export const ArchitecturalMask = React.memo(function ArchitecturalMask({
  children,
  delay = 0,
  direction = "up",
  className = "",
  immediate = false,
}) {
  const prefersReducedMotion = useReducedMotion();

  const hiddenClip =
    direction === "left"
      ? "inset(0% 100% 0% 0%)"
      : direction === "right"
        ? "inset(0% 0% 0% 100%)"
        : "inset(14% 0% 0% 0%)";

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ clipPath: hiddenClip, opacity: 0.45 }}
      {...(immediate
        ? { animate: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } }
        : {
            whileInView: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 },
            viewport: { once: true, amount: 0.14, margin: `${SCROLL_MARGINS.LATE}px` },
          })}
      transition={{
        duration: DURATIONS.SLOW / 1000,
        ease: EASING.ARCHITECTURAL,
        delay,
      }}
      className={`overflow-hidden ${className}`}
    >
      <motion.div
        initial={{ scale: 1.08 }}
        {...(immediate
          ? { animate: { scale: 1 } }
          : {
              whileInView: { scale: 1 },
              viewport: { once: true, amount: 0.14, margin: `${SCROLL_MARGINS.LATE}px` },
            })}
        transition={{
          duration: (DURATIONS.SLOW + 250) / 1000,
          ease: EASING.ARCHITECTURAL,
          delay,
        }}
        className="w-full h-full will-change-transform"
      >
        {children}
      </motion.div>
    </motion.div>
  );
});

/**
 * Animated architectural drafting rule (draws left-to-right on scroll or mount).
 */
export const ArchitecturalRule = React.memo(function ArchitecturalRule({
  className = "",
  delay = 0,
  immediate = false,
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <span className={`ngi-rule ${className}`} aria-hidden="true" />;
  }

  return (
    <motion.span
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      {...(immediate
        ? { animate: { scaleX: 1 } }
        : {
            whileInView: { scaleX: 1 },
            viewport: { once: true, amount: 0.5 },
          })}
      transition={{
        duration: 0.75,
        ease: EASING.ARCHITECTURAL,
        delay,
      }}
      style={{ transformOrigin: "left" }}
      className={`ngi-rule ${className}`}
    />
  );
});

/**
 * Coordinated parent-child stagger container for grids & card rows.
 */
export const StaggerGrid = React.memo(function StaggerGrid({
  children,
  className = "",
  stagger = STAGGER.STANDARD,
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? "visible" : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.08, margin: `${SCROLL_MARGINS.LATE}px` }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReducedMotion ? 0 : stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
});

export const StaggerItem = React.memo(function StaggerItem({ children, className = "" }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: prefersReducedMotion ? 0.01 : DURATIONS.MEDIUM / 1000,
            ease: EASING.ARCHITECTURAL,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
});

/**
 * Subtle cursor-following image frame (GPU transform only, disabled on touch/reduced-motion).
 */
export const CursorTiltFrame = React.memo(function CursorTiltFrame({
  children,
  className = "",
  intensity = 8,
}) {
  const prefersReducedMotion = useReducedMotion();
  const isTouch = useMemo(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(pointer: coarse)").matches;
  }, []);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smoothX = useSpring(mx, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothY = useSpring(my, { stiffness: 120, damping: 24, mass: 0.5 });

  if (prefersReducedMotion || isTouch) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        mx.set(nx * intensity);
        my.set(ny * intensity);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      style={{ x: smoothX, y: smoothY }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
});

/**
 * Animated geometric NextGen Interiors architectural drafting mark.
 */
export const BrandMark = React.memo(function BrandMark({ size = 18, animated = false }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <motion.rect
        x="2"
        y="2"
        width="20"
        height="20"
        stroke="#C8A46A"
        strokeWidth="1.35"
        initial={animated && !prefersReducedMotion ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 0.85 }}
        animate={{ pathLength: 1, opacity: 0.85 }}
        transition={{ duration: 0.7, ease: EASING.ARCHITECTURAL }}
      />
      <motion.rect
        x="8.5"
        y="8.5"
        width="7"
        height="7"
        fill="#7A5415"
        initial={animated && !prefersReducedMotion ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, delay: animated ? 0.25 : 0, ease: EASING.ARCHITECTURAL }}
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  );
});

export function CountUp({ to = 100, duration = 1100, suffix = "", className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [value, setValue] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!inView) return undefined;
    if (prefersReducedMotion || duration <= 0) {
      setValue(to);
      return undefined;
    }

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(to * eased));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [inView, to, duration, prefersReducedMotion]);

  return (
    <span ref={ref} className={className}>
      {prefersReducedMotion ? to : value}
      {suffix}
    </span>
  );
}

export const ParallaxImage = React.memo(function ParallaxImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  loading = "lazy",
}) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [-22, 22]);

  return (
    <div ref={ref} className={`ngi-image-zoom relative overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        style={{ y, scale: 1.07 }}
        className={`w-full h-full object-cover will-change-transform ${imgClassName}`}
        loading={loading}
        decoding="async"
      />
    </div>
  );
});
