import { useState, useEffect, useCallback, useRef, memo } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  m,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "framer-motion";
import { Menu, X, ArrowUpRight, Phone, MessageCircle } from "lucide-react";
import BrandLogo from "@/components/site/BrandLogo";
import { BUSINESS, whatsappUrl } from "@/data/business";
import { EASING } from "@/lib/animationConfig";
import { prefetchRoute } from "@/lib/prefetch";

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

const SECONDARY_LINKS = [
  { to: "/services", label: "Services" },
  { to: "/process", label: "Process" },
  { to: "/journal", label: "Journal" },
  { to: "/faq", label: "FAQ" },
];

const Navbar = memo(function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const prevScrollY = useRef(0);
  const toggleBtnRef = useRef(null);
  const drawerRef = useRef(null);
  const wasOpenRef = useRef(false);
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const isProjectGallery =
    (pathname.startsWith("/portfolio/") && pathname !== "/portfolio/") ||
    (pathname.startsWith("/work/") && pathname !== "/work/");
  const isWorkLanding = pathname === "/portfolio" || pathname === "/work";
  // Project pages now open on the light alabaster canvas, so the header keeps dark ink.
  const overDarkHero = false;

  const navText = overDarkHero ? "text-white" : "text-[#241E18]";
  const mutedNavText = overDarkHero
    ? "text-white/85 hover:text-[#E4C991]"
    : "text-[#6E604F] hover:text-[#7A5415]";

  const { scrollY, scrollYProgress } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 24;
    setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));

    if (isProjectGallery && !open && !prefersReducedMotion) {
      const delta = latest - prevScrollY.current;
      if (latest <= 48) {
        setNavHidden((prev) => (prev ? false : prev));
      } else if (delta > 6 && latest > 110) {
        setNavHidden((prev) => (prev ? prev : true));
      } else if (delta < -4) {
        setNavHidden((prev) => (prev ? false : prev));
      }
    } else {
      setNavHidden((prev) => (prev ? false : prev));
    }
    prevScrollY.current = latest;
  });

  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleMenu = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    setOpen(false);
    setNavHidden(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        toggleBtnRef.current?.focus();
      }
      return undefined;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.__ngiLenis?.stop?.();

    const focusTimer = window.setTimeout(() => {
      const firstLink = drawerRef.current?.querySelector("a, button");
      firstLink?.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = [
          toggleBtnRef.current,
          ...Array.from(
            drawerRef.current.querySelectorAll(
              'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ),
        ].filter(Boolean);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.__ngiLenis?.start?.();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <header
        data-testid="site-navbar"
        onFocusCapture={() => {
          if (navHidden) setNavHidden(false);
        }}
        onClick={(e) => {
          if (open && e.target === e.currentTarget) closeMenu();
        }}
        className={`fixed top-0 left-0 right-0 z-50 transition-[transform,opacity,background-color,border-color] duration-300 ${
          navHidden && !open ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
        } ${
          scrolled || open
            ? "bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E5DAC7]"
            : overDarkHero
              ? "bg-gradient-to-b from-[#10100F]/50 to-transparent border-b border-transparent"
              : isWorkLanding
                ? "bg-[#E8E2D5]/92 backdrop-blur-sm border-b border-[#10100F]/10"
                : "bg-[#FCFBF8]/92 backdrop-blur-sm border-b border-[#E5DAC7]/80"
        }`}
      >
        <div className="ngi-container flex items-center justify-between h-[76px] md:h-[88px]">
          <Link
            to="/"
            data-testid="nav-logo"
            aria-label="NextGen Interiors — Home"
            onClick={closeMenu}
            className="inline-flex items-center shrink-0 py-1 group focus-visible:outline-none"
          >
            <BrandLogo
              variant="nav"
              tone={overDarkHero ? "dark" : "light"}
              className="h-[52px] sm:h-[58px] md:h-[64px] w-auto transition-opacity duration-300 group-hover:opacity-85"
            />
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-10 xl:gap-12">
            {NAV.map((n) => {
              const active = n.match(pathname);
              return (
                <NavLink
                  key={n.to}
                  to={n.to}
                  onMouseEnter={() => prefetchRoute(n.to)}
                  onFocus={() => prefetchRoute(n.to)}
                  data-testid={`nav-${n.label.toLowerCase()}`}
                  className={`relative py-1.5 text-[11px] font-medium tracking-[0.22em] uppercase transition-colors ${
                    active ? `${navText} font-semibold` : `${mutedNavText} ngi-link-underline`
                  }`}
                  end={n.to === "/"}
                >
                  <span>{n.label}</span>
                  {active && (
                    <m.span
                      initial={prefersReducedMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.28, ease: EASING.ARCHITECTURAL }}
                      style={{ transformOrigin: "left" }}
                      className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] ${
                        overDarkHero ? "bg-[#E4C991]" : "bg-[#8C713B]"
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
              onMouseEnter={() => prefetchRoute("/consultation")}
              onFocus={() => prefetchRoute("/consultation")}
              data-testid="nav-book-cta"
              onClick={closeMenu}
              className={`magnetic hidden md:inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-[11px] font-semibold tracking-[0.2em] uppercase transition-all duration-300 rounded-[2px] group ${
                overDarkHero
                  ? "border border-white/40 bg-[#10100F]/35 text-white hover:bg-[#7A5415] hover:border-[#7A5415]"
                  : "bg-[#7A5415] text-white hover:bg-[#56390B]"
              }`}
            >
              <span>Book Consultation</span>
              <ArrowUpRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <button
              ref={toggleBtnRef}
              type="button"
              data-testid="nav-mobile-toggle"
              onClick={toggleMenu}
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              aria-label={open ? "Close menu" : "Open menu"}
              className={`lg:hidden w-11 h-11 shrink-0 flex items-center justify-center rounded-[2px] border transition-colors duration-300 ${
                overDarkHero
                  ? "border-white/35 text-white hover:border-[#E4C991]"
                  : "border-[#D7C7AE] text-[#241E18] hover:border-[#7A5415] hover:text-[#7A5415]"
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={open ? "close" : "menu"}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, rotate: -45 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 45 }}
                  transition={{ duration: 0.16 }}
                >
                  {open ? <X size={18} /> : <Menu size={18} />}
                </m.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Scroll reading progress hairline in Aged Gold */}
        <m.div
          aria-hidden="true"
          className="h-[1.5px] bg-[#8C713B] origin-left"
          style={{ scaleX: prefersReducedMotion ? 0 : scrollYProgress }}
        />
      </header>

      <AnimatePresence>
        {open && (
          <div
            className="lg:hidden fixed inset-x-0 top-[78px] md:top-[90px] bottom-0 z-40 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
          >
            {/* Click-outside backdrop */}
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.24 }}
              onClick={closeMenu}
              aria-hidden="true"
              className="fixed inset-x-0 top-[78px] md:top-[90px] bottom-0 bg-[#10100F]/30 backdrop-blur-[2px]"
            />

            <m.div
              ref={drawerRef}
              id="mobile-nav-drawer"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.3, ease: EASING.ARCHITECTURAL }}
              className="relative z-10 w-full sm:max-w-md bg-[#FCFBF8] border-t sm:border-l border-[#E5DAC7] overflow-y-auto"
            >
              <div className="px-6 sm:px-8 py-8 sm:py-10 flex flex-col justify-between min-h-full gap-8">
                <div>
                  <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#E5DAC7] border-b border-[#E5DAC7]">
                    {NAV.map((n, index) => {
                      const active = n.match(pathname);
                      return (
                        <m.div
                          key={n.to}
                          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.3,
                            delay: prefersReducedMotion ? 0 : 0.04 + index * 0.04,
                            ease: EASING.ARCHITECTURAL,
                          }}
                        >
                          <NavLink
                            to={n.to}
                            onClick={closeMenu}
                            data-testid={`mobile-nav-${n.label.toLowerCase()}`}
                            className={`py-4 sm:py-5 flex items-center justify-between font-serif text-3xl sm:text-4xl transition-colors ${
                              active ? "text-[#7A5415]" : "text-[#241E18] hover:text-[#7A5415]"
                            }`}
                            end={n.to === "/"}
                          >
                            <span>{n.label}</span>
                            <span className="text-[11px] font-sans tracking-[0.2em] uppercase text-[#735929]">
                              0{index + 1}
                            </span>
                          </NavLink>
                        </m.div>
                      );
                    })}
                  </nav>

                  <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                    {SECONDARY_LINKS.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={closeMenu}
                        className="py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E604F] hover:text-[#7A5415] transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <m.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.32, delay: prefersReducedMotion ? 0 : 0.18, ease: EASING.ARCHITECTURAL }}
                  className="pb-4 space-y-3"
                >
                  <Link
                    to="/consultation"
                    onClick={closeMenu}
                    data-testid="mobile-nav-book"
                    className="ngi-button-primary w-full justify-between"
                  >
                    <span>Book Consultation</span>
                    <ArrowUpRight size={16} />
                  </Link>
                  <div className="grid grid-cols-2 gap-3">
                    <a
                      href={`tel:${BUSINESS.phoneRaw}`}
                      className="inline-flex items-center justify-center gap-2 border border-[#D7C7AE] bg-white px-4 py-3 min-h-[44px] text-[11px] font-semibold tracking-[0.16em] uppercase text-[#241E18] rounded-[2px] hover:border-[#7A5415] transition-colors"
                    >
                      <Phone size={14} className="text-[#7A5415]" />
                      <span>Call Studio</span>
                    </a>
                    <a
                      href={whatsappUrl()}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 border border-[#D7C7AE] bg-white px-4 py-3 min-h-[44px] text-[11px] font-semibold tracking-[0.16em] uppercase text-[#241E18] rounded-[2px] hover:border-[#7A5415] transition-colors"
                    >
                      <MessageCircle size={14} className="text-[#7A5415]" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </m.div>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
});

export default Navbar;
