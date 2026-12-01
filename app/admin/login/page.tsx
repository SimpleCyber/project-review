"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import {
  FaGraduationCap,
  FaUserTie,
  FaLock,
  FaEnvelope,
  FaArrowLeft,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
  FaShieldAlt,
} from "react-icons/fa";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { adminLogin, user, isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      if (isAdmin) {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
    }
  }, [user, isAdmin, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await adminLogin(email, password);
      router.push("/admin");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Invalid administrator credentials.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-slate-900">
      {/* Left Side - Dark Cover */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#051329] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.14),_transparent_55%)] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <FaGraduationCap size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight">
              ProjectReview
            </span>
          </Link>

          <div className="max-w-[460px] mt-20">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-semibold mb-6 border border-amber-400/20">
              <FaShieldAlt size={11} />
              Faculty &amp; Administration
            </div>
            <h1 className="text-4xl xl:text-5xl font-extrabold mb-5 leading-[1.12] tracking-tight">
              Evaluate &amp; Guide{" "}
              <span className="text-emerald-400">Every Batch.</span>
            </h1>
            <p className="text-slate-300 text-base leading-relaxed mb-8">
              Sign in to review student project submissions, inspect linked
              repositories and PDFs, publish notices, and manage batch deadline
              locks.
            </p>

            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Review synopses, reports &amp; source code in one queue</span>
              </div>
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Lock or unlock submissions per academic batch</span>
              </div>
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Broadcast announcements to student dashboards</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-sm text-slate-400 flex items-center gap-6">
          <span>© 2026 ProjectReview</span>
          <Link href="/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-white transition-colors">
            Terms
          </Link>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-[440px] animate-fade-in">
          <div className="flex items-center justify-between mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-600 transition-colors"
            >
              <FaArrowLeft size={12} />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/login"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              Student Login →
            </Link>
          </div>

          {/* Mobile Brand */}
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold flex items-center justify-center">
              <FaGraduationCap size={18} />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              ProjectReview
            </span>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-900/5 p-7 sm:p-9">
            <div className="flex items-center gap-3.5 mb-7">
              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center text-amber-600 shrink-0">
                <FaUserTie size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Faculty Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Administrative access for project reviews
                </p>
              </div>
            </div>

            {error && <div className="alert alert-error mb-6">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  className="label text-xs font-semibold text-slate-700 mb-1.5"
                  htmlFor="email"
                >
                  Faculty Email
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <FaEnvelope size={14} />
                  </span>
                  <input
                    id="email"
                    type="email"
                    placeholder="faculty@college.edu"
                    className="input !py-2.5 !pl-10 !bg-slate-50/70 !border-slate-200 focus:!bg-white"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  className="label text-xs font-semibold text-slate-700 mb-1.5"
                  htmlFor="password"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <FaLock size={14} />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="input !py-2.5 !pl-10 !pr-11 !bg-slate-50/70 !border-slate-200 focus:!bg-white"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 mt-2 bg-[#051329] hover:bg-slate-800 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                disabled={loading}
              >
                {loading ? <div className="spinner" /> : "Access Faculty Panel"}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
              Lost access? Contact your department IT administrator.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
