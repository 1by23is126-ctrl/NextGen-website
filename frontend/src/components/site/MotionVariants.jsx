/**
 * MotionVariants.jsx
 * Comprehensive motion and animation system for Awwwards-level experiences
 * Inspired by Apple product launches - slow, elegant, purposeful
 */

import { motion } from "framer-motion";

// =============================================================================
// EASING FUNCTIONS
// =============================================================================
// Custom easing for premium feel
export const EASING = {
  // Apple-inspired easing
  smooth: [0.22, 1, 0.36, 1], // Power4.easeOut equivalent
  out: [0.16, 1, 0.3, 1],
  in: [0.7, 0, 0.84, 0],
  inOut: [0.65, 0, 0.35, 1],
  
  // Architectural precision
  architectural: [0.2, 0.6, 0.8, 0.4],
  
  // Editorial (slightly faster)
  editorial: [0.33, 1, 0.68, 1],
};

// =============================================================================
// STAGGER VARIANTS (for sequential animations)
// =============================================================================
export const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0,
    },
  },
};

export const containerStaggerVariants = (staggerDelay = 0.12, delayChildren = 0) => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: staggerDelay,
      delayChildren,
    },
  },
});

// =============================================================================
// FADE VARIANTS
// =============================================================================
export const fadeInVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.8, ease: EASING.smooth },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.6, ease: EASING.smooth },
  },
};

export const fadeInUpVariants = {
  initial: { opacity: 0, y: 24 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: EASING.smooth },
  },
  exit: { opacity: 0, y: -24, transition: { duration: 0.6 } },
};

export const fadeInDownVariants = {
  initial: { opacity: 0, y: -24 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: EASING.smooth },
  },
};

export const fadeInLeftVariants = {
  initial: { opacity: 0, x: -24 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.9, ease: EASING.smooth },
  },
};

export const fadeInRightVariants = {
  initial: { opacity: 0, x: 24 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.9, ease: EASING.smooth },
  },
};

// =============================================================================
// SCALE VARIANTS
// =============================================================================
export const scaleInVariants = {
  initial: { opacity: 0, scale: 0.92 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 1, ease: EASING.smooth },
  },
};

export const scaleInCenterVariants = {
  initial: { opacity: 0, scale: 0.88 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 1.1, ease: EASING.smooth },
  },
};

// =============================================================================
// IMAGE REVEAL VARIANTS (Architectural & Editorial)
// =============================================================================
export const imageRevealVariants = {
  initial: { opacity: 0, scale: 1.08 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 1.2, ease: EASING.smooth },
  },
};

export const imageMaskVariants = {
  initial: { clipPath: "inset(100% 0% 0% 0%)" },
  animate: {
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: 1.4, ease: EASING.smooth },
  },
};

export const imageParallaxVariants = (offset = 50) => ({
  initial: { opacity: 0, y: offset },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 1, ease: EASING.smooth },
  },
});

// =============================================================================
// TEXT REVEAL VARIANTS
// =============================================================================
export const textRevealVariants = {
  initial: { opacity: 0, y: "110%" },
  animate: {
    opacity: 1,
    y: "0%",
    transition: { duration: 1, ease: EASING.smooth },
  },
};

export const textRevealByCharVariants = {
  initial: { opacity: 0, y: 12 },
  animate: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.8, ease: EASING.smooth },
  }),
};

// =============================================================================
// BLUR & BACKDROP VARIANTS
// =============================================================================
export const blurInVariants = {
  initial: { opacity: 0, filter: "blur(10px)" },
  animate: {
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: 1, ease: EASING.smooth },
  },
};

export const backdropBlurVariants = {
  initial: { backdropFilter: "blur(0px)" },
  animate: {
    backdropFilter: "blur(8px)",
    transition: { duration: 0.6, ease: EASING.smooth },
  },
};

// =============================================================================
// ROTATE & TILT VARIANTS (Subtle)
// =============================================================================
export const subtleTiltVariants = {
  initial: { opacity: 0, rotateY: 8, perspective: 1000 },
  animate: {
    opacity: 1,
    rotateY: 0,
    transition: { duration: 1, ease: EASING.smooth },
  },
};

// =============================================================================
// SLIDER & CAROUSEL VARIANTS
// =============================================================================
export const slideFromRightVariants = {
  initial: { opacity: 0, x: 100 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.8, ease: EASING.smooth },
  },
  exit: { opacity: 0, x: -100, transition: { duration: 0.6 } },
};

export const slideFromLeftVariants = {
  initial: { opacity: 0, x: -100 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.8, ease: EASING.smooth },
  },
  exit: { opacity: 0, x: 100, transition: { duration: 0.6 } },
};

// =============================================================================
// DRAWING & STROKE VARIANTS (SVG Lines for Architectural Theme)
// =============================================================================
export const strokeDrawVariants = {
  initial: { strokeDashoffset: 1000 },
  animate: {
    strokeDashoffset: 0,
    transition: { duration: 2, ease: EASING.smooth },
  },
};

// =============================================================================
// HOVER VARIANTS
// =============================================================================
export const hoverLiftVariants = {
  initial: { y: 0 },
  hover: { y: -8, transition: { duration: 0.3, ease: EASING.out } },
};

export const hoverScaleVariants = {
  initial: { scale: 1 },
  hover: { scale: 1.02, transition: { duration: 0.4, ease: EASING.out } },
};

export const hoverGlowVariants = {
  initial: { boxShadow: "0px 0px 0px rgba(201, 168, 106, 0)" },
  hover: {
    boxShadow: "0px 12px 40px rgba(201, 168, 106, 0.15)",
    transition: { duration: 0.4, ease: EASING.out },
  },
};

// =============================================================================
// TAP/CLICK VARIANTS
// =============================================================================
export const tapScaleVariants = {
  tap: { scale: 0.94 },
};

// =============================================================================
// PROGRESS INDICATOR VARIANTS
// =============================================================================
export const progressBarVariants = {
  initial: { scaleX: 0, originX: 0 },
  animate: {
    scaleX: 1,
    transition: { duration: 1.2, ease: EASING.smooth },
  },
};

// =============================================================================
// MODAL & OVERLAY VARIANTS
// =============================================================================
export const overlayFadeVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

export const modalSlideUpVariants = {
  initial: { opacity: 0, y: 40 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASING.smooth },
  },
  exit: { opacity: 0, y: 40, transition: { duration: 0.3 } },
};

// =============================================================================
// BLUEPRINT/ARCHITECTURAL LINE VARIANTS
// =============================================================================
export const blueprintLineVariants = {
  initial: { pathLength: 0, opacity: 0 },
  animate: {
    pathLength: 1,
    opacity: 1,
    transition: { duration: 1.8, ease: EASING.smooth },
  },
};

export const blueprintGridVariants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: {
    opacity: 0.08,
    scale: 1,
    transition: { duration: 1.2, ease: EASING.smooth },
  },
};

// =============================================================================
// FLOATING & AMBIENT MOTION
// =============================================================================
export const floatVariants = {
  animate: {
    y: [0, -8, 0],
    transition: { duration: 4, ease: "easeInOut", repeat: Infinity },
  },
};

export const floatRandomVariants = (duration = 5, offset = 12) => ({
  animate: {
    y: [0, offset, -offset, 0],
    x: [0, 4, -4, 0],
    transition: { duration, ease: "easeInOut", repeat: Infinity },
  },
});

// =============================================================================
// PAGE TRANSITION VARIANTS
// =============================================================================
export const pageEnterVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.6, ease: EASING.smooth },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.4, ease: EASING.smooth },
  },
};

export const pageTransitionVariants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: EASING.smooth, delayChildren: 0.1, staggerChildren: 0.08 },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: { duration: 0.4, ease: EASING.in },
  },
};

// =============================================================================
// COMPONENT EXPORT HELPER
// =============================================================================
export const Motion = {
  EASING,
  fadeInVariants,
  fadeInUpVariants,
  fadeInDownVariants,
  fadeInLeftVariants,
  fadeInRightVariants,
  scaleInVariants,
  imageRevealVariants,
  imageMaskVariants,
  textRevealVariants,
  blurInVariants,
  slideFromRightVariants,
  slideFromLeftVariants,
  hoverLiftVariants,
  hoverScaleVariants,
  hoverGlowVariants,
  tapScaleVariants,
  overlayFadeVariants,
  modalSlideUpVariants,
  blueprintLineVariants,
  floatVariants,
  pageEnterVariants,
  pageTransitionVariants,
  containerVariants,
  containerStaggerVariants,
};

export default Motion;
