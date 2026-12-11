import { memo, useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import BrandLogo from "@/components/site/BrandLogo";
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
    }, 480);
    return () => window.clearTimeout(timer);
  }, [done, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: 0.65, ease: EASING.EMPHASIS }}
          className="fixed inset-0 z-[100] bg-[#100F0D] text-[#FCFBF8] flex items-center justify-center pointer-events-none border-b border-[#8C713B]/40"
          data-testid="page-loader"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-6 px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: EASING.ARCHITECTURAL }}
              style={{
                maskImage: "radial-gradient(circle at center, black 55%, transparent 96%)",
                WebkitMaskImage: "radial-gradient(circle at center, black 55%, transparent 96%)",
              }}
            >
              <BrandLogo
                variant="full"
                tone="original"
                className="w-60 sm:w-72 md:w-80 h-auto"
              />
            </motion.div>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, delay: 0.14, ease: EASING.ARCHITECTURAL }}
              className="h-px bg-[#C8A46A] w-[180px] origin-left"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

export default PageLoader;
