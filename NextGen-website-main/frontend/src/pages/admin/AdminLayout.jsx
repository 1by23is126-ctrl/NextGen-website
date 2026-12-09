import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Inbox, BookOpen, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import PageMeta from "@/components/site/PageMeta";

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
      <div className="min-h-screen flex items-center justify-center bg-[#FCFBF8] text-[#5E4F3D]">
        Loading Studio Control…
      </div>
    );
  }
  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FCFBF8]" data-testid="admin-layout">
      <PageMeta title="Studio Control" />

      {/* Mobile Header */}
      <header className="md:hidden bg-[#EFE6D6] text-[#241E18] px-5 py-4 flex items-center justify-between border-b border-[#D7C7AE]">
        <Link to="/" className="flex items-center gap-3">
          <span className="block w-2 h-2 bg-[#7A5415]" />
          <span className="font-serif text-lg">
            NextGen <span className="italic text-[#7A5415]">Interiors</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-label={mobileNavOpen ? "Close admin menu" : "Open admin menu"}
          className="p-2 border border-[#D7C7AE] rounded-[2px]"
        >
          {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      <aside
        className={`${
          mobileNavOpen ? "flex" : "hidden"
        } md:flex w-full md:w-64 shrink-0 bg-[#EFE6D6] text-[#241E18] flex-col border-b md:border-b-0 md:border-r border-[#D7C7AE]`}
      >
        <div className="hidden md:block p-6 border-b border-[#D7C7AE]">
          <Link to="/" className="flex items-center gap-3">
            <span className="block w-2 h-2 bg-[#7A5415]" />
            <span className="font-serif text-lg">
              NextGen <span className="italic text-[#7A5415]">Interiors</span>
            </span>
          </Link>
          <div className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#9A7438] mt-3">
            Studio Control
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Studio Control navigation">
          <NavLink
            to="/admin/leads"
            data-testid="admin-nav-leads"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-[11px] font-semibold tracking-[0.2em] uppercase rounded-[2px] transition-colors ${
                isActive ? "bg-[#7A5415] text-white" : "hover:bg-[#FCFBF8] text-[#5E4F3D]"
              }`
            }
          >
            <Inbox size={16} />
            <span>Leads</span>
          </NavLink>
          <NavLink
            to="/admin/blog"
            data-testid="admin-nav-blog"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-[11px] font-semibold tracking-[0.2em] uppercase rounded-[2px] transition-colors ${
                isActive ? "bg-[#7A5415] text-white" : "hover:bg-[#FCFBF8] text-[#5E4F3D]"
              }`
            }
          >
            <BookOpen size={16} />
            <span>Journal</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-[#D7C7AE]">
          <div className="text-[10px] uppercase tracking-[0.18em] text-[#7A6A56] mb-1">Signed in as</div>
          <div className="text-sm mb-4 truncate text-[#241E18] font-medium">{user.email}</div>
          <button
            type="button"
            onClick={handleLogout}
            data-testid="admin-logout"
            className="w-full flex items-center justify-center gap-2 border border-[#D7C7AE] bg-[#FCFBF8] hover:border-[#7A5415] hover:text-[#7A5415] px-4 py-3 text-[10px] font-semibold tracking-[0.22em] uppercase transition-colors rounded-[2px]"
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
