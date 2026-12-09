/**
 * animationConfig.js
 * Centralized motion language for NextGen Interiors.
 * Calibrated for architectural restraint, GPU compositing, and luxury editorial pacing.
 */

export const DURATIONS = {
  QUICK: 280,
  STANDARD: 550,
  MEDIUM: 820,
  SLOW: 1050,
  SCROLL_MOMENTUM: 1100,
  EXTENDED: 1500,
};

export const EASING = {
  // Signature architectural deceleration (expo-out feel)
  ARCHITECTURAL: [0.19, 1, 0.22, 1],
  // Primary smooth reveal
  PRIMARY: [0.22, 1, 0.36, 1],
  // Secondary responsive curve
  SECONDARY: [0.23, 1, 0.32, 1],
  // Curtain / mask wipe
  EMPHASIS: [0.77, 0, 0.18, 1],
  // Subtle opacity / hover
  SUBTLE: [0.25, 0.46, 0.45, 0.94],
};

export const EASING_FUNCTIONS = {
  exponentialEaseOut: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  cubicEaseOut: (t) => 1 - Math.pow(1 - t, 3),
  quadraticEaseOut: (t) => 1 - (1 - t) * (1 - t),
  linear: (t) => t,
};

export const SCROLL_MARGINS = {
  EARLY: -120,
  STANDARD: -60,
  LATE: -24,
  AT_CENTER: 0,
};

export const STAGGER = {
  TIGHT: 0.045,
  STANDARD: 0.08,
  RELAXED: 0.12,
  LOOSE: 0.18,
};

export const SCALE = {
  MICRO: 0.985,
  SLIGHT: 1.02,
  MEDIUM: 1.04,
  SETTLE_START: 1.08,
  LARGE: 1.12,
};

export const VARIANTS = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  revealUp: {
    hidden: { opacity: 0, y: 22 },
    visible: { opacity: 1, y: 0 },
  },
  maskUp: {
    hidden: { opacity: 0.25, clipPath: "inset(14% 0% 0% 0%)" },
    visible: { opacity: 1, clipPath: "inset(0% 0% 0% 0%)" },
  },
  scaleUp: {
    hidden: { opacity: 0, scale: 0.98 },
    visible: { opacity: 1, scale: 1 },
  },
};

export const TRANSITIONS = {
  quick: { duration: DURATIONS.QUICK / 1000, ease: EASING.PRIMARY },
  standard: { duration: DURATIONS.STANDARD / 1000, ease: EASING.PRIMARY },
  medium: { duration: DURATIONS.MEDIUM / 1000, ease: EASING.ARCHITECTURAL },
  slow: { duration: DURATIONS.SLOW / 1000, ease: EASING.ARCHITECTURAL },
  extended: { duration: DURATIONS.EXTENDED / 1000, ease: EASING.ARCHITECTURAL },
};

export default {
  DURATIONS,
  EASING,
  EASING_FUNCTIONS,
  SCROLL_MARGINS,
  STAGGER,
  SCALE,
  VARIANTS,
  TRANSITIONS,
};
