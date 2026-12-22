import { useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/data/business";
import { AnimatePresence, m, useScroll, useMotionValueEvent, useReducedMotion } from "framer-motion";

export default function WhatsAppButton() {
  const [visible, setVisible] = useState(false);
  const { pathname } = useLocation();
  const { scrollY } = useScroll();
  const prefersReducedMotion = useReducedMotion();

  const hideOnWork =
    pathname.startsWith("/portfolio") || pathname.startsWith("/work");

  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 320;
    setVisible((prev) => (prev === next ? prev : next));
  });

  if (hideOnWork) return null;

  return (
    <AnimatePresence>
      {visible && (
        <m.a
          key="whatsapp-fab"
          data-testid="floating-whatsapp"
          href={whatsappUrl()}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat with NextGen Interiors on WhatsApp"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="magnetic fixed bottom-6 right-6 z-40 group"
        >
          <div className="bg-[#7A5415] hover:bg-[#56390B] text-white border border-[#C8A46A]/60 w-[52px] h-[52px] rounded-[2px] flex items-center justify-center transition-colors duration-300 shadow-[0_14px_32px_rgba(36,30,24,0.18)]">
            <MessageCircle size={20} strokeWidth={1.6} />
          </div>
          <span className="hidden md:block absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-[#FFFFFF] text-[#241E18] border border-[#D7C7AE] text-[10px] font-semibold tracking-[0.2em] uppercase px-3.5 py-2 whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 pointer-events-none rounded-[2px] shadow-sm">
            Chat on WhatsApp
          </span>
        </m.a>
      )}
    </AnimatePresence>
  );
}
