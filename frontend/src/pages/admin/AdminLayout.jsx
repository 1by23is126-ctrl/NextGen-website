import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Images,
  Inbox,
  BookOpen,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import BrandLogo from "@/components/site/BrandLogo";
import PageMeta from "@/components/site/PageMeta";

const ADMIN_NAV = [
  { to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard, testId: "admin-nav-dashboard" },
  { to: "/admin/projects", label: "Projects CMS", icon: FolderKanban, testId: "admin-nav-projects" },
  { to: "/admin/media", label: "Media Library", icon: Images, testId: "admin-nav-media" },
  { to: "/admin/leads", label: "Consultations", icon: Inbox, testId: "admin-nav-leads" },
  { to: "/admin/blog", label: "Journal", icon: BookOpen, testId: "admin-nav-blog" },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!loading && !user) navigate("/admin/login", { replace: true });
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0C0B0A] text-[#A89F91]">
        Initializing Studio Command Centre…
      </div>
    );
  }
  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row bg-[#0C0B0A] text-[#F5F2EB]"
      data-testid="admin-layout"
    >
      <PageMeta title="Studio Command Centre" />

      {/* Mobile Header */}
      <header className="sticky top-0 z-40 md:hidden bg-[#141311] text-[#F5F2EB] px-5 py-3.5 flex items-center justify-between border-b border-[#26231F]">
        <Link to="/admin" aria-label="Studio Command Centre" className="inline-flex items-center shrink-0">
          <BrandLogo variant="nav" tone="dark" className="h-11 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-label={mobileNavOpen ? "Close admin menu" : "Open admin menu"}
          className="p-2 border border-[#2E2A24] rounded-[2px] text-[#F5F2EB]"
        >
          {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      <aside
        className={`${
          mobileNavOpen ? "flex" : "hidden"
        } md:flex w-full md:w-64 shrink-0 bg-[#141311] text-[#F5F2EB] flex-col border-b md:border-b-0 md:border-r border-[#26231F] md:sticky md:top-0 md:h-screen`}
      >
        <div className="hidden md:block p-6 border-b border-[#26231F]">
          <Link to="/admin" aria-label="Studio Command Centre" className="inline-flex items-center shrink-0">
            <BrandLogo variant="nav" tone="dark" className="h-12 w-auto" />
          </Link>
          <div className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#C8A46A] mt-3">
            Command Centre
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Studio Command navigation" data-lenis-prevent>
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                data-testid={item.testId}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 text-[11px] font-semibold tracking-[0.18em] uppercase rounded-[2px] transition-colors ${
                    isActive
                      ? "bg-[#C8A46A] text-[#0C0B0A]"
                      : "text-[#A89F91] hover:bg-[#1B1916] hover:text-[#F5F2EB]"
                  }`
                }
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#26231F] space-y-3">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#C8A46A] border border-[#2E2A24] hover:border-[#C8A46A] rounded-[2px] transition-colors"
          >
            <span>View Live Site</span>
            <ArrowUpRight size={13} />
          </Link>

          <div className="pt-2">
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#6E6559] mb-1">
              Signed in as
            </div>
            <div className="text-xs mb-3 truncate text-[#F5F2EB] font-medium">{user.email}</div>
            <button
              type="button"
              onClick={handleLogout}
              data-testid="admin-logout"
              className="w-full flex items-center justify-center gap-2 border border-[#2E2A24] bg-[#1B1916] hover:border-[#C8A46A] hover:text-[#C8A46A] px-4 py-2.5 text-[10px] font-semibold tracking-[0.22em] uppercase transition-colors rounded-[2px]"
            >
              <LogOut size={13} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 bg-[#0C0B0A] overflow-x-hidden" data-lenis-prevent>
        <Outlet />
      </main>
    </div>
  );
}
