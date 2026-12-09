/**
 * ScrollMotionHooks.jsx
 * Advanced scroll-based motion utilities for architectural reveals and parallax
 */

import { useScroll, useTransform, useMotionValue, useSpring } from "framer-motion";
import { useRef, useEffect } from "react";

// =============================================================================
// PARALLAX HOOK - Multi-layer depth parallax
// =============================================================================
export const useParallax = (speed = 0.5) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [0, 100 * speed]);
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);

  return { ref, y, opacity };
};

// =============================================================================
// PARALLAX WITH CUSTOM RANGE
// =============================================================================
export const useParallaxRange = (startY = 0, endY = 100, startOpacity = 0, endOpacity = 1) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [startY, endY]);
  const opacity = useTransform(scrollYProgress, [0, 1], [startOpacity, endOpacity]);

  return { ref, y, opacity };
};

// =============================================================================
// SCALE PARALLAX - Image zoom based on scroll
// =============================================================================
export const useScaleParallax = (minScale = 1, maxScale = 1.15) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end center"],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [minScale, maxScale]);

  return { ref, scale };
};

// =============================================================================
// ROTATION PARALLAX - Subtle rotation on scroll
// =============================================================================
export const useRotationParallax = (maxRotation = 8) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start center", "end center"],
  });

  const rotateY = useTransform(scrollYProgress, [0, 1], [-maxRotation, maxRotation]);

  return { ref, rotateY };
};

// =============================================================================
// REVEAL PARALLAX - Text/image reveal with parallax depth
// =============================================================================
export const useRevealParallax = (revealStart = 0.3, revealEnd = 0.7) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // Clip path reveal effect
  const clipPath = useTransform(scrollYProgress, [revealStart, revealEnd], [
    "inset(100% 0% 0% 0%)",
    "inset(0% 0% 0% 0%)",
  ]);

  const y = useTransform(scrollYProgress, [0, revealStart, revealEnd, 1], [40, 40, 0, 0]);

  return { ref, clipPath, y };
};

// =============================================================================
// ARCHITECTURAL LINE DRAW - SVG stroke animation
// =============================================================================
export const useDrawStroke = (duration = 2) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 20%"],
  });

  const strokeDashoffset = useTransform(scrollYProgress, [0, 0.3], [1000, 0]);

  return { ref, strokeDashoffset };
};

// =============================================================================
// DIRECTIONAL SLIDE - Slide from direction based on scroll
// =============================================================================
export const useDirectionalSlide = (direction = "left", distance = 100) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const axis = direction === "left" || direction === "right" ? "x" : "y";
  const multiplier = direction === "right" || direction === "down" ? 1 : -1;
  const startValue = direction === "left" || direction === "right" ? [distance * multiplier, 0] : [distance * multiplier, 0];

  const motion = useTransform(scrollYProgress, [0, 1], startValue);

  return { ref, [axis]: motion };
};

// =============================================================================
// BLUR PARALLAX - Blur effect based on scroll position
// =============================================================================
export const useBlurParallax = (minBlur = 0, maxBlur = 10) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 20%"],
  });

  const blur = useTransform(scrollYProgress, [0, 0.5, 1], [maxBlur, minBlur, maxBlur]);

  return { ref, blur: blur.get() };
};

// =============================================================================
// SMOOTH SCROLL POSITION - Get smooth scroll position
// =============================================================================
export const useSmoothScrollPosition = () => {
  const { scrollY } = useScroll();
  const scrollYSmoothed = useSpring(scrollY, {
    damping: 30,
    mass: 0.1,
    stiffness: 300,
  });

  return scrollYSmoothed;
};

// =============================================================================
// SCROLL PROGRESS - Get scroll progress of element
// =============================================================================
export const useScrollProgress = () => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref });
  return { ref, scrollYProgress };
};

// =============================================================================
// HORIZONTAL SCROLL - Horizontal movement based on vertical scroll
// =============================================================================
export const useHorizontalScroll = (speed = 1) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const x = useTransform(scrollYProgress, [0, 1], [0, -100 * speed]);

  return { ref, x };
};

// =============================================================================
// VIEWPORT TRIGGER - Trigger animation when element enters viewport
// =============================================================================
export const useViewportTrigger = (threshold = 0.2) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "start 15%"],
  });

  // Returns 0 when below viewport, 1 when in view
  const isInView = useTransform(scrollYProgress, [0, threshold, 1 - threshold, 1], [0, 1, 1, 0]);

  return { ref, isInView };
};

// =============================================================================
// COUNTER ANIMATION - Smooth number counting
// =============================================================================
export const useCounterAnimation = (from = 0, to = 100, duration = 2000) => {
  const count = useMotionValue(from);
  const rounded = useTransform(count, (v) => Math.round(v));

  useEffect(() => {
    let animationFrameId;
    const startTime = Date.now();

    const animate = () => {
      const now = Date.now();
      const progress = Math.min((now - startTime) / duration, 1);
      const value = from + (to - from) * progress;
      count.set(value);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, [from, to, duration, count]);

  return rounded;
};

// =============================================================================
// MULTI-LAYER PARALLAX - Complex parallax with multiple layers
// =============================================================================
export const useMultiLayerParallax = (layers = [{ speed: 0.2 }, { speed: 0.5 }, { speed: 0.8 }]) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const layerMotions = layers.map((layer) =>
    useTransform(scrollYProgress, [0, 1], [0, 100 * layer.speed])
  );

  return { ref, layerMotions };
};

// =============================================================================
// HERO PARALLAX - Optimized for hero sections
// =============================================================================
export const useHeroParallax = (offset = [0, 200]) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end center"],
  });

  const y = useTransform(scrollYProgress, [0, 1], offset);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.2]);

  return { ref, y, opacity, scale };
};

export default {
  useParallax,
  useParallaxRange,
  useScaleParallax,
  useRotationParallax,
  useRevealParallax,
  useDrawStroke,
  useDirectionalSlide,
  useBlurParallax,
  useSmoothScrollPosition,
  useScrollProgress,
  useHorizontalScroll,
  useViewportTrigger,
  useCounterAnimation,
  useMultiLayerParallax,
  useHeroParallax,
};
