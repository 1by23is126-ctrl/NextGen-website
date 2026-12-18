import { memo, useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { EASING } from "@/lib/animationConfig";

const PageLoader = memo(function PageLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [done, setDone] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return sessionStorage.getItem("ngi_intro_seen") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (done) return undefined;
    if (prefersReducedMotion) {
      setDone(true);
      try {
        sessionStorage.setItem("ngi_intro_seen", "1");
      } catch {
        // ignore
      }
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setDone(true);
      try {
        sessionStorage.setItem("ngi_intro_seen", "1");
      } catch {
        // ignore
      }
    }, 520);
    return () => window.clearTimeout(timer);
  }, [done, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.48, ease: EASING.ARCHITECTURAL }}
          className="fixed top-0 left-0 right-0 z-[100] h-[2px] bg-[#C8A46A] origin-left pointer-events-none"
          data-testid="page-loader"
          aria-hidden="true"
        />
      )}
    </AnimatePresence>
  );
});

export default PageLoader;
