import { useEffect } from "react";
import Lenis from "lenis";

export default function SmoothScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouchDevice =
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches;
    if (reducedMotion || isTouchDevice) return undefined;

    const lenis = new Lenis({
      duration: 0.9,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.15,
      normalizeWheel: true,
      gestureOrientation: "vertical",
    });

    window.__ngiLenis = lenis;

    let rafId = 0;
    let idleFrames = 0;

    const startLoop = () => {
      idleFrames = 0;
      if (rafId) return;
      rafId = window.requestAnimationFrame(raf);
    };

    const raf = (time) => {
      lenis.raf(time);
      const isMoving = lenis.isScrolling || Math.abs(lenis.velocity || 0) > 0.02;
      if (isMoving) {
        idleFrames = 0;
        rafId = window.requestAnimationFrame(raf);
      } else if (idleFrames < 4) {
        idleFrames += 1;
        rafId = window.requestAnimationFrame(raf);
      } else {
        rafId = 0;
      }
    };

    const origScrollTo = lenis.scrollTo.bind(lenis);
    lenis.scrollTo = (...args) => {
      startLoop();
      return origScrollTo(...args);
    };

    window.addEventListener("wheel", startLoop, { passive: true });
    window.addEventListener("touchstart", startLoop, { passive: true });
    window.addEventListener("keydown", startLoop, { passive: true });
    window.addEventListener("scroll", startLoop, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", startLoop);
      window.removeEventListener("touchstart", startLoop);
      window.removeEventListener("keydown", startLoop);
      window.removeEventListener("scroll", startLoop);
      if (window.__ngiLenis === lenis) delete window.__ngiLenis;
      lenis.destroy();
    };
  }, []);

  return null;
}
