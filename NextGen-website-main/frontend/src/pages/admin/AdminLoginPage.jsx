import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import PageMeta from "@/components/site/PageMeta";
import { optimizeImageUrl } from "@/lib/utils";

export default function AdminLoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) navigate("/admin/leads", { replace: true });
  }, [user, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) {
      toast.success("Welcome back.");
      navigate("/admin/leads", { replace: true });
    } else {
      setError(res.error || "Invalid credentials");
    }
  };

  return (
    <div data-testid="admin-login-page" className="min-h-screen flex bg-[#FCFBF8]">
      <PageMeta title="Studio Login" description="NextGen Interiors studio administration sign in." />

      <div className="hidden md:flex md:w-1/2 bg-[#EFE6D6] text-[#241E18] relative overflow-hidden border-r border-[#D7C7AE]">
        <img
          src={optimizeImageUrl("https://images.pexels.com/photos/20418771/pexels-photo-20418771.jpeg", 1400, 80)}
          alt="NextGen Interiors residence"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="relative z-10 p-12 lg:p-16 flex flex-col justify-between w-full">
          <Link to="/" className="flex items-center gap-3">
            <span className="block w-2 h-2 bg-[#7A5415]" />
            <span className="font-serif text-xl text-[#241E18]">
              NextGen <span className="italic text-[#7A5415]">Interiors</span>
            </span>
          </Link>
          <div>
            <div className="ngi-overline text-[#9A7438] mb-4">
              <span className="ngi-rule" />Studio Control
            </div>
            <h2 className="font-serif text-4xl lg:text-5xl font-light leading-tight text-[#241E18]">
              The quiet panel behind the practice.
            </h2>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.form
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          onSubmit={onSubmit}
          className="w-full max-w-md"
        >
          <div className="ngi-overline mb-4">
            <span className="ngi-rule" />Studio Login
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-light leading-tight mb-10 text-[#241E18]">
            Welcome back.
          </h1>

          <div className="space-y-6">
            <div>
              <label htmlFor="admin-login-email" className="ngi-page-label block mb-2">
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
                className="w-full bg-white border border-[#D7C7AE] focus:border-[#7A5415] outline-none px-4 py-3 text-base rounded-[2px] text-[#241E18]"
              />
            </div>
            <div>
              <label htmlFor="admin-login-password" className="ngi-page-label block mb-2">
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
                className="w-full bg-white border border-[#D7C7AE] focus:border-[#7A5415] outline-none px-4 py-3 text-base rounded-[2px] text-[#241E18]"
              />
            </div>
            {error && (
              <p role="alert" data-testid="admin-login-error" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              data-testid="admin-login-submit"
              className="w-full ngi-button-primary disabled:opacity-60"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </div>

          <Link
            to="/"
            className="mt-10 inline-block text-[10px] font-semibold tracking-[0.22em] uppercase text-[#5E4F3D] ngi-link-underline hover:text-[#7A5415]"
          >
            &larr; Back to site
          </Link>
        </motion.form>
      </div>
    </div>
  );
}
