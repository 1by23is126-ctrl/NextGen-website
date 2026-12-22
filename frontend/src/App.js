import "@/App.css";
import React, { Component, Suspense, lazy, memo, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { LazyMotion, m, MotionConfig, useReducedMotion } from "framer-motion";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import BrandLogo from "@/components/site/BrandLogo";
import HomePage from "@/pages/HomePage";
import domAnimation from "@/lib/motionFeatures";
import { EASING } from "@/lib/animationConfig";
import { trackRouteVisit } from "@/lib/analytics";

const SmoothScroll = lazy(() => import("@/components/site/SmoothScroll"));
const CursorFX = lazy(() => import("@/components/site/CursorFX"));
const WhatsAppButton = lazy(() => import("@/components/site/WhatsAppButton"));
const LazyToaster = lazy(() =>
  import("sonner").then((mod) => ({ default: mod.Toaster }))
);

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
const AdminDashboardPage = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const AdminProjectsPage = lazy(() => import("@/pages/admin/AdminProjectsPage"));
const AdminMediaPage = lazy(() => import("@/pages/admin/AdminMediaPage"));
const AdminLeadsPage = lazy(() => import("@/pages/admin/AdminLeadsPage"));
const AdminBlogPage = lazy(() => import("@/pages/admin/AdminBlogPage"));

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FCFBF8] flex items-center justify-center px-6">
          <div className="w-full max-w-md border border-[#D7C7AE] bg-white px-8 py-12 text-center rounded-[2px]">
            <BrandLogo variant="monogram" tone="light" className="mx-auto mb-5 h-10 w-auto" />
            <h1 className="font-serif text-3xl font-light text-[#241E18]">
              Something interrupted this view.
            </h1>
            <p className="mt-3 text-sm text-[#5E4F3D] leading-relaxed">
              Please refresh the page or return to the studio home.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="ngi-button-primary"
              >
                Reload Page
              </button>
              <a href="/" className="ngi-button-secondary">
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const RouteFallback = memo(function RouteFallback() {
  return <div className="min-h-screen bg-[#FCFBF8]" aria-hidden="true" />;
});

function DeferredEnhancements() {
  const [ready, setReady] = useState(false);
  const [enableDesktopCursor, setEnableDesktopCursor] = useState(false);

  useEffect(() => {
    const canUseCursor =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnableDesktopCursor(canUseCursor);

    let idleId;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => setReady(true), { timeout: 600 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = window.setTimeout(() => setReady(true), 120);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <SmoothScroll />
      {enableDesktopCursor && <CursorFX />}
      <LazyToaster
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
    </Suspense>
  );
}

function AppShell() {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const isAdminRoute = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (window.__ngiLenis) {
      window.__ngiLenis.scrollTo(0, { immediate: true });
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    trackRouteVisit(location.pathname);
  }, [location.pathname]);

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

      <RouteErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
          <m.div
            key={location.pathname}
            id={!isAdminRoute ? "main-content" : undefined}
            initial={prefersReducedMotion ? false : { opacity: 0.92 }}
            animate={{ opacity: 1 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: EASING.ARCHITECTURAL }}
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
                <Route index element={<AdminDashboardPage />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="projects" element={<AdminProjectsPage />} />
                <Route path="media" element={<AdminMediaPage />} />
                <Route path="leads" element={<AdminLeadsPage />} />
                <Route path="blog" element={<AdminBlogPage />} />
              </Route>

              <Route path="*" element={<main><NotFoundPage /></main>} />
            </Routes>
          </m.div>
        </Suspense>
      </RouteErrorBoundary>

      {!isAdminRoute && (
        <>
          <Footer />
          <Suspense fallback={null}>
            <WhatsAppButton />
          </Suspense>
        </>
      )}
    </>
  );
}

function App() {
  return (
    <div className="App">
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <AuthProvider>
              <DeferredEnhancements />
              <AppShell />
            </AuthProvider>
          </BrowserRouter>
        </MotionConfig>
      </LazyMotion>
    </div>
  );
}

export default App;
