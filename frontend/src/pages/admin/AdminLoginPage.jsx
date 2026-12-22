import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { m, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import BrandLogo from "@/components/site/BrandLogo";
import PageMeta from "@/components/site/PageMeta";
import { ADMIN_PLAYFAIR } from "@/components/admin/AdminUI";

export default function AdminLoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) navigate("/admin", { replace: true });
  }, [user, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) {
      toast.success("Signed in to Studio Command Centre.");
      navigate("/admin", { replace: true });
    } else {
      setError(res.error || "Invalid credentials");
    }
  };

  return (
    <div
      data-testid="admin-login-page"
      className="min-h-screen flex bg-[#0C0B0A] text-[#F5F2EB]"
    >
      <PageMeta
        title="Studio Command Centre — Sign In"
        description="NextGen Interiors studio administration and CMS sign in."
      />

      <div className="hidden md:flex md:w-1/2 bg-[#141311] relative overflow-hidden border-r border-[#26231F]">
        <img
          src="/assets/projects/prasad-residence/01-living-lounge-fluted-screen-960w.webp"
          alt="NextGen Interiors architectural residence"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0A] via-[#0C0B0A]/65 to-[#0C0B0A]/45" />
        <div className="relative z-10 p-12 lg:p-16 flex flex-col justify-between w-full">
          <Link to="/" aria-label="NextGen Interiors — Home" className="inline-flex items-center shrink-0">
            <BrandLogo variant="nav" tone="dark" className="h-14 w-auto" />
          </Link>
          <div>
            <div className="inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C8A46A] mb-4">
              <span className="inline-block w-6 h-px bg-[#C8A46A]" aria-hidden="true" />
              <span>Studio Command Centre</span>
            </div>
            <h2
              style={ADMIN_PLAYFAIR}
              className="text-4xl lg:text-5xl font-normal leading-[1.08] text-[#F5F2EB]"
            >
              Architecture, analytics, and studio governance in one ledger.
            </h2>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-[#0C0B0A]">
        <m.form
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          onSubmit={onSubmit}
          className="w-full max-w-md bg-[#141311] border border-[#26231F] p-8 sm:p-10 rounded-[2px]"
        >
          <div className="inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C8A46A] mb-4">
            <span className="inline-block w-5 h-px bg-[#C8A46A]" aria-hidden="true" />
            <span>Studio Access</span>
          </div>
          <h1
            style={ADMIN_PLAYFAIR}
            className="text-3xl sm:text-4xl font-normal leading-tight mb-8 text-[#F5F2EB]"
          >
            Sign in.
          </h1>

          <div className="space-y-6">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A89F91] mb-2"
              >
                Email
              </label>
              <input
                id="admin-login-email"
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="admin-login-email"
                className="w-full bg-[#1B1916] border border-[#2E2A24] focus:border-[#C8A46A] outline-none px-4 py-3 text-base rounded-[2px] text-[#F5F2EB]"
              />
            </div>
            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A89F91] mb-2"
              >
                Password
              </label>
              <input
                id="admin-login-password"
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="admin-login-password"
                className="w-full bg-[#1B1916] border border-[#2E2A24] focus:border-[#C8A46A] outline-none px-4 py-3 text-base rounded-[2px] text-[#F5F2EB]"
              />
            </div>
            {error && (
              <p role="alert" data-testid="admin-login-error" className="text-sm text-[#FCA5A5]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              data-testid="admin-login-submit"
              className="w-full bg-[#C8A46A] hover:bg-[#D8B77E] text-[#0C0B0A] font-semibold text-[11px] uppercase tracking-[0.22em] py-3.5 rounded-[2px] transition-colors disabled:opacity-60"
            >
              {loading ? "Authenticating…" : "Enter Command Centre"}
            </button>
          </div>

          <Link
            to="/"
            className="mt-8 inline-block text-[10px] font-semibold tracking-[0.22em] uppercase text-[#A89F91] hover:text-[#C8A46A] transition-colors"
          >
            &larr; Return to public site
          </Link>
        </m.form>
      </div>
    </div>
  );
}
