const ROUTE_LOADERS = {
  "/about": () => import("@/pages/AboutPage"),
  "/studio": () => import("@/pages/AboutPage"),
  "/services": () => import("@/pages/ServicesPage"),
  "/portfolio": () => import("@/pages/PortfolioPage"),
  "/work": () => import("@/pages/PortfolioPage"),
  "/process": () => import("@/pages/ProcessPage"),
  "/testimonials": () => import("@/pages/TestimonialsPage"),
  "/journal": () => import("@/pages/BlogPage"),
  "/faq": () => import("@/pages/FAQPage"),
  "/contact": () => import("@/pages/ContactPage"),
  "/consultation": () => import("@/pages/ConsultationPage"),
  "/privacy": () => import("@/pages/PrivacyPage"),
};

const prefetched = new Set();

export function prefetchRoute(path) {
  if (!path || prefetched.has(path)) return;
  const loader = ROUTE_LOADERS[path];
  if (loader) {
    prefetched.add(path);
    loader().catch(() => {
      prefetched.delete(path);
    });
  }
}
