/**
 * EnhancedNavigation.jsx
 * Premium navigation with smooth scroll detection and elegant transitions
 * Context-aware styling based on scroll position
 */

import { useEffect, useState, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { EASING } from "@/components/site/MotionVariants";

const NAVIGATION_ITEMS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Journal", href: "/journal" },
  { label: "Process", href: "/process" },
  { label: "Contact", href: "/contact" },
];

export default function EnhancedNavigation() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navBackground, setNavBackground] = useState("bg-[#F7F5F2]/90");
  const location = useLocation();
  const { scrollY } = useScroll();

  // Detect scroll position for background transitions
  useEffect(() => {
    const unsubscribe = scrollY.onChange((latest) => {
      if (latest > 100) {
        setIsScrolled(true);
        setNavBackground("bg-[#F7F5F2]/95 backdrop-blur-md");
      } else {
        setIsScrolled(false);
        setNavBackground("bg-[#F7F5F2]/80");
      }
    });
    return unsubscribe;
  }, [scrollY]);

  return (
    <>
      {/* Main Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASING.smooth }}
        className={`fixed left-0 right-0 top-0 z-50 border-b border-[#0B0B0D]/5 ${navBackground} transition-all duration-300 backdrop-blur-[2px]`}
        data-testid="enhanced-navigation"
      >
        <div className="px-6 md:px-12 lg:px-24 py-4 md:py-5 flex items-center justify-between">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <Link
              to="/"
              className="group flex items-center gap-2 text-lg font-light tracking-tight text-[#0B0B0D] transition-colors hover:text-[#C9A86A]"
              data-testid="nav-logo"
            >
              <motion.div
                className="h-6 w-px bg-current"
                animate={{
                  scaleY: isScrolled ? 0.8 : 1,
                }}
                transition={{ duration: 0.3 }}
              />
              <span className="font-serif">NextGen</span>
            </Link>
          </motion.div>

          {/* Desktop Menu */}
          <div className="hidden items-center gap-1 md:flex">
            {NAVIGATION_ITEMS.map((item, i) => {
              const isActive =
                location.pathname === item.href ||
                (item.href !== "/" && location.pathname.startsWith(item.href));

              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.1 + i * 0.05,
                    ease: EASING.smooth,
                  }}
                >
                  <Link
                    to={item.href}
                    className="group relative px-3 py-2 text-[12px] uppercase tracking-[0.15em] text-[#0B0B0D] transition-colors hover:text-[#C9A86A]"
                  >
                    {item.label}

                    {/* Animated underline */}
                    <motion.div
                      layoutId="navUnderline"
                      className="absolute bottom-0 left-0 right-0 h-px bg-[#C9A86A]"
                      initial={{ scaleX: 0, originX: 0 }}
                      animate={{
                        scaleX: isActive ? 1 : 0,
                      }}
                      transition={{ duration: 0.4, ease: EASING.smooth }}
                    />
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {/* Right Section - CTA */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="hidden items-center gap-4 lg:flex"
          >
            <Link
              to="/consultation"
              className="group inline-flex items-center gap-2 border border-[#0B0B0D]/30 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-[#0B0B0D] transition-all duration-300 hover:border-[#C9A86A] hover:text-[#C9A86A]"
              data-testid="nav-consultation-cta"
            >
              Consult
              <ArrowUpRight
                size={12}
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </motion.div>

          {/* Mobile Menu Toggle */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-[#0B0B0D] transition-colors hover:text-[#C9A86A]"
            aria-label="Toggle menu"
            data-testid="mobile-menu-toggle"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </motion.button>
        </div>

        {/* Scroll Progress Indicator */}
        {isScrolled && (
          <motion.div
            className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-[#C9A86A] to-transparent"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8 }}
          />
        )}
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: EASING.smooth }}
            className="fixed top-16 left-0 right-0 z-40 border-b border-[#0B0B0D]/10 bg-[#F7F5F2] md:hidden"
            data-testid="mobile-menu"
          >
            <div className="px-6 py-8 space-y-4">
              {NAVIGATION_ITEMS.map((item, i) => {
                const isActive =
                  location.pathname === item.href ||
                  (item.href !== "/" && location.pathname.startsWith(item.href));

                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link
                      to={item.href}
                      className={`block py-3 text-sm uppercase tracking-[0.15em] transition-colors ${
                        isActive
                          ? "text-[#C9A86A]"
                          : "text-[#0B0B0D] hover:text-[#C9A86A]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                );
              })}

              {/* Mobile CTA */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: NAVIGATION_ITEMS.length * 0.05 }}
                className="border-t border-[#0B0B0D]/10 pt-6 mt-6"
              >
                <Link
                  to="/consultation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 border border-[#0B0B0D] bg-[#0B0B0D] py-3 text-[11px] uppercase tracking-[0.2em] text-[#F7F5F2] transition-all hover:bg-[#C9A86A] hover:text-[#0B0B0D]"
                >
                  Book Consultation
                  <ArrowUpRight size={12} />
                </Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spacer for fixed nav */}
      <div className="h-16 md:h-20" />
    </>
  );
}
