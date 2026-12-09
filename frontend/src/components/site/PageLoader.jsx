import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function PageLoader() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setDone(true), reduceMotion ? 250 : 1450);
    return () => clearTimeout(t);
  }, []);
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ y: 0 }}
          exit={{ y: "-101%" }}
          transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1] }}
          className="fixed inset-0 z-[100] bg-[#0B0B0D] text-[#F7F5F2] flex items-center justify-center"
          data-testid="page-loader"
        >
          <div className="flex flex-col items-center gap-6">
            <motion.span
              initial={{ scale: 0.6, opacity: 0, rotate: 0 }}
              animate={{ scale: 1, opacity: 1, rotate: 45 }}
              transition={{ duration: 0.8, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="block w-3 h-3 border border-[#C9A86A] bg-[#C9A86A]/20"
            />
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="font-serif text-2xl md:text-3xl tracking-tight"
            >
              NextGen <span className="italic text-[#C9A86A]">Interiors</span>
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: 200 }}
              transition={{ duration: 1.1, delay: 0.3, ease: "easeInOut" }}
              className="h-px bg-gradient-to-r from-transparent via-[#C9A86A] to-transparent"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
