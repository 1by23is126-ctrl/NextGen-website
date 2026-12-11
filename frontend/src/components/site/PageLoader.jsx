import { memo, useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { BrandMark } from "@/components/site/Motion";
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
    }, 680);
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
          className="fixed inset-0 z-[100] bg-[#FCFBF8] text-[#241E18] flex items-center justify-center pointer-events-none border-b border-[#D7C7AE]"
          data-testid="page-loader"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-5">
            <BrandMark size={28} animated />
            <div className="overflow-hidden">
              <motion.div
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.12, ease: EASING.ARCHITECTURAL }}
                className="font-serif text-2xl md:text-3xl tracking-tight text-[#241E18]"
              >
                NextGen <span className="italic text-[#7A5415]">Interiors</span>
              </motion.div>
            </div>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.55, delay: 0.14, ease: EASING.ARCHITECTURAL }}
              className="h-px bg-[#C8A46A] w-[180px] origin-left"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

export default PageLoader;
