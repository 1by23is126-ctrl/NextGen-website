import "@/App.css";
import React, { Suspense, lazy, memo } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "framer-motion";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import SmoothScroll from "@/components/site/SmoothScroll";
import CursorFX from "@/components/site/CursorFX";
import ScrollToTop from "@/components/site/ScrollToTop";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import WhatsAppButton from "@/components/site/WhatsAppButton";
import PageLoader from "@/components/site/PageLoader";
import { EASING } from "@/lib/animationConfig";

const HomePage = lazy(() => import("@/pages/HomePage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const ServicesPage = lazy(() => import("@/pages/ServicesPage"));
const ServiceDetailPage = lazy(() => import("@/pages/ServiceDetailPage"));
const PortfolioPage = lazy(() => import("@/pages/PortfolioPage"));
const ProjectDetailPage = lazy(() => import("@/pages/ProjectDetailPage"));
const ProcessPage = lazy(() => import("@/pages/ProcessPage"));
const TestimonialsPage = lazy(() => import("@/pages/TestimonialsPage"));
const BlogPage = lazy(() => import("@/pages/BlogPage"));
const BlogDetailPage = lazy(() => import("@/pages/BlogDetailPage"));
const FAQPage = lazy(() => import("@/pages/FAQPage"));
const ContactPage = lazy(() => import("@/pages/ContactPage"));
const ConsultationPage = lazy(() => import("@/pages/ConsultationPage"));
const PrivacyPage = lazy(() => import("@/pages/PrivacyPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const AdminLoginPage = lazy(() => import("@/pages/admin/AdminLoginPage"));
const AdminLayout = lazy(() => import("@/pages/admin/AdminLayout"));
const AdminLeadsPage = lazy(() => import("@/pages/admin/AdminLeadsPage"));
const AdminBlogPage = lazy(() => import("@/pages/admin/AdminBlogPage"));

const RouteFallback = memo(function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#FCFBF8] flex items-center justify-center px-6">
      <div className="w-full max-w-sm border border-[#D7C7AE] bg-white px-8 py-10 text-center rounded-[2px]">
        <div className="mx-auto mb-4 h-2 w-2 bg-[#7A5415]" />
        <div className="font-serif text-xl tracking-tight text-[#241E18]">Loading studio page</div>
        <div className="mt-2 text-xs tracking-[0.18em] uppercase text-[#6E604F]">
          NextGen Interiors
        </div>
      </div>
    </div>
  );
});

function AppShell() {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      {!isAdminRoute && (
        <>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:bg-[#7A5415] focus:text-white focus:px-4 focus:py-2 focus:text-xs focus:uppercase focus:tracking-widest"
          >
            Skip to content
          </a>
          <Navbar />
        </>
      )}

      <Suspense fallback={<RouteFallback />}>
        <AnimatePresence
          mode="wait"
          onExitComplete={() => {
            if (window.__ngiLenis) {
              window.__ngiLenis.scrollTo(0, { immediate: true });
            }
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
          }}
        >
          <motion.div
            key={location.pathname}
            id={!isAdminRoute ? "main-content" : undefined}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.34, ease: EASING.ARCHITECTURAL }}
          >
            <Routes location={location}>
              <Route path="/" element={<main><HomePage /></main>} />
              <Route path="/about" element={<main><AboutPage /></main>} />
              <Route path="/studio" element={<main><AboutPage /></main>} />
              <Route path="/services" element={<main><ServicesPage /></main>} />
              <Route path="/services/:slug" element={<main><ServiceDetailPage /></main>} />
              <Route path="/portfolio" element={<main><PortfolioPage /></main>} />
              <Route path="/portfolio/:slug" element={<main><ProjectDetailPage /></main>} />
              <Route path="/work" element={<main><PortfolioPage /></main>} />
              <Route path="/work/:slug" element={<main><ProjectDetailPage /></main>} />
              <Route path="/process" element={<main><ProcessPage /></main>} />
              <Route path="/testimonials" element={<main><TestimonialsPage /></main>} />
              <Route path="/journal" element={<main><BlogPage /></main>} />
              <Route path="/journal/:slug" element={<main><BlogDetailPage /></main>} />
              <Route path="/faq" element={<main><FAQPage /></main>} />
              <Route path="/contact" element={<main><ContactPage /></main>} />
              <Route path="/consultation" element={<main><ConsultationPage /></main>} />
              <Route path="/privacy" element={<main><PrivacyPage /></main>} />

              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminLeadsPage />} />
                <Route path="leads" element={<AdminLeadsPage />} />
                <Route path="blog" element={<AdminBlogPage />} />
              </Route>

              <Route path="*" element={<main><NotFoundPage /></main>} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </Suspense>

      {!isAdminRoute && (
        <>
          <Footer />
          <WhatsAppButton />
        </>
      )}
    </>
  );
}

function App() {
  return (
    <div className="App">
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuthProvider>
            <SmoothScroll />
            <CursorFX />
            <ScrollToTop />
            <PageLoader />
            <Toaster
              position="bottom-center"
              toastOptions={{
                style: {
                  background: "#241E18",
                  color: "#FCFBF8",
                  border: "1px solid #C8A46A",
                  borderRadius: "2px",
                },
              }}
            />
            <AppShell />
          </AuthProvider>
        </BrowserRouter>
      </MotionConfig>
    </div>
  );
}

export default App;
