import { useState, useEffect, useCallback, memo } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import { Menu, X, ArrowUpRight, Phone, MessageCircle } from "lucide-react";
import { BrandMark } from "@/components/site/Motion";
import { BUSINESS, whatsappUrl } from "@/data/business";
import { EASING } from "@/lib/animationConfig";

const NAV = [
  { to: "/", label: "Home", match: (p) => p === "/" },
  {
    to: "/portfolio",
    label: "Work",
    match: (p) => p.startsWith("/portfolio") || p.startsWith("/work"),
  },
  {
    to: "/about",
    label: "Studio",
    match: (p) =>
      p === "/about" ||
      p === "/studio" ||
      p.startsWith("/services") ||
      p === "/process",
  },
  {
    to: "/contact",
    label: "Contact",
    match: (p) => p === "/contact" || p === "/consultation",
  },
];

const Navbar = memo(function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const isDarkHeroRoute =
    (pathname.startsWith("/portfolio/") && pathname !== "/portfolio/") ||
    (pathname.startsWith("/work/") && pathname !== "/work/");
  const overDarkHero = !scrolled && !open && isDarkHeroRoute;

  const navText = overDarkHero ? "text-white" : "text-[#241E18]";
  const mutedNavText = overDarkHero
    ? "text-white/85 hover:text-[#E4C991]"
    : "text-[#6E604F] hover:text-[#7A5415]";

  const { scrollY, scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 24);
  });

  const toggleMenu = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header
      data-testid="site-navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-500 ${
        scrolled || open
          ? "bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E5DAC7]"
          : overDarkHero
            ? "bg-gradient-to-b from-[#241E18]/60 to-transparent border-b border-white/15"
            : "bg-[#FCFBF8]/92 backdrop-blur-sm border-b border-[#E5DAC7]/80"
      }`}
    >
      <div className="ngi-container flex items-center justify-between h-[74px] md:h-[82px]">
        <Link to="/" data-testid="nav-logo" className="flex items-center gap-3 group shrink-0">
          <span className="transition-transform duration-500 group-hover:rotate-45">
            <BrandMark size={16} />
          </span>
          <span className={`font-serif text-xl md:text-2xl tracking-tight transition-colors duration-300 ${navText}`}>
            NextGen{" "}
            <span className={`italic font-normal ${overDarkHero ? "text-[#E4C991]" : "text-[#7A6A56]"}`}>
              Interiors
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-10 xl:gap-12">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <NavLink
                key={n.to}
                to={n.to}
                data-testid={`nav-${n.label.toLowerCase()}`}
                className={`relative py-1.5 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors ${
                  active ? `${navText} font-semibold` : `${mutedNavText} ngi-link-underline`
                }`}
                end={n.to === "/"}
              >
                <span>{n.label}</span>
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.38, ease: EASING.ARCHITECTURAL }}
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] ${
                      overDarkHero ? "bg-[#E4C991]" : "bg-[#7A5415]"
                    }`}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/consultation"
            data-testid="nav-book-cta"
            className={`magnetic hidden md:inline-flex items-center gap-2 px-5 py-2.5 text-[11px] font-semibold tracking-[0.2em] uppercase transition-all duration-300 rounded-[2px] group ${
              overDarkHero
                ? "border border-white/40 bg-[#241E18]/35 text-white hover:bg-[#7A5415] hover:border-[#7A5415]"
                : "bg-[#7A5415] text-white hover:bg-[#56390B]"
            }`}
          >
            <span>Book Consultation</span>
            <ArrowUpRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <button
            type="button"
            data-testid="nav-mobile-toggle"
            onClick={toggleMenu}
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            aria-label={open ? "Close menu" : "Open menu"}
            className={`lg:hidden w-10 h-10 shrink-0 flex items-center justify-center rounded-[2px] border transition-colors duration-300 ${
              overDarkHero
                ? "border-white/35 text-white hover:border-[#E4C991]"
                : "border-[#D7C7AE] text-[#241E18] hover:border-[#7A5415] hover:text-[#7A5415]"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "close" : "menu"}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, rotate: -45 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 45 }}
                transition={{ duration: 0.18 }}
              >
                {open ? <X size={18} /> : <Menu size={18} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Scroll reading progress hairline in Dark Burnished Gold */}
      <motion.div
        aria-hidden="true"
        className="h-[2px] bg-[#7A5415] origin-left"
        style={{ scaleX: prefersReducedMotion ? 0 : smoothProgress }}
      />

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav-drawer"
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" }
            }
            animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" }
            }
            transition={{ duration: 0.42, ease: EASING.ARCHITECTURAL }}
            className="lg:hidden fixed inset-x-0 top-[76px] bottom-0 bg-[#FCFBF8] border-t border-[#E5DAC7] overflow-y-auto z-50"
          >
            <div className="ngi-container py-10 flex flex-col justify-between min-h-full gap-10">
              <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#E5DAC7] border-b border-[#E5DAC7]">
                {NAV.map((n, index) => {
                  const active = n.match(pathname);
                  return (
                    <motion.div
                      key={n.to}
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.38,
                        delay: prefersReducedMotion ? 0 : 0.06 + index * 0.05,
                        ease: EASING.ARCHITECTURAL,
                      }}
                    >
                      <NavLink
                        to={n.to}
                        data-testid={`mobile-nav-${n.label.toLowerCase()}`}
                        className={`py-5 flex items-center justify-between font-serif text-4xl transition-colors ${
                          active ? "text-[#7A5415]" : "text-[#241E18] hover:text-[#7A5415]"
                        }`}
                        end={n.to === "/"}
                      >
                        <span>{n.label}</span>
                        <span className="text-[11px] font-sans tracking-[0.2em] uppercase text-[#9A7438]">
                          0{index + 1}
                        </span>
                      </NavLink>
                    </motion.div>
                  );
                })}
              </nav>

              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.3, ease: EASING.ARCHITECTURAL }}
                className="pb-6 space-y-4"
              >
                <Link
                  to="/consultation"
                  data-testid="mobile-nav-book"
                  className="ngi-button-primary w-full justify-between"
                >
                  <span>Book Consultation</span>
                  <ArrowUpRight size={16} />
                </Link>
                <div className="grid grid-cols-2 gap-3">
                  <a
                    href={`tel:${BUSINESS.phoneRaw}`}
                    className="inline-flex items-center justify-center gap-2 border border-[#D7C7AE] bg-white px-4 py-3 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#241E18] rounded-[2px]"
                  >
                    <Phone size={14} className="text-[#7A5415]" />
                    <span>Call Studio</span>
                  </a>
                  <a
                    href={whatsappUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 border border-[#D7C7AE] bg-white px-4 py-3 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#241E18] rounded-[2px]"
                  >
                    <MessageCircle size={14} className="text-[#7A5415]" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
});

export default Navbar;
