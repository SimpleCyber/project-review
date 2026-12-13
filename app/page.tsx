"use client";

import Link from "next/link";
import {
  FaGraduationCap,
  FaUserTie,
  FaCheckCircle,
  FaCode,
  FaCloudUploadAlt,
  FaLock,
  FaGithub,
  FaStar,
  FaCodeBranch,
  FaArrowRight,
  FaPlayCircle,
  FaBell,
  FaHistory,
  FaBars,
  FaTimes,
  FaBook,
  FaEnvelope,
  FaShieldAlt,
} from "react-icons/fa";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";

export default function LandingPage() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [repoStats, setRepoStats] = useState({ stars: 0, forks: 0 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(isAdmin ? "/admin" : "/dashboard");
    }
  }, [user, isAdmin, authLoading, router]);

  const handleBuyResources = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError("");
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/dodo/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: checkoutEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.checkout_url) {
        throw new Error(data.error || "Unable to start checkout.");
      }
      window.location.href = data.checkout_url;
    } catch (err: unknown) {
      setCheckoutError(
        err instanceof Error ? err.message : "Something went wrong."
      );
      setCheckoutLoading(false);
    }
  };

  useEffect(() => {
    const fetchRepoStats = async () => {
      try {
        const res = await fetch(
          "https://api.github.com/repos/SimpleCyber/project-review"
        );
        const data = await res.json();
        if (data.stargazers_count !== undefined) {
          setRepoStats({
            stars: data.stargazers_count,
            forks: data.forks_count,
          });
        }
      } catch (err) {
        console.error("Error fetching repo stats:", err);
      }
    };
    fetchRepoStats();
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-emerald-500/20">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 max-w-7xl mx-auto w-full">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <FaGraduationCap size={22} />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">
                ProjectReview
              </span>
              <span className="text-[11px] font-medium text-slate-500 mt-0.5">
                Academic Review Portal
              </span>
            </div>
          </Link>

          {/* Center Anchor Links */}
          <div className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a
              href="#workflow"
              className="hover:text-emerald-600 transition-colors"
            >
              How It Works
            </a>
            <a
              href="#demo"
              className="hover:text-emerald-600 transition-colors"
            >
              Live Demo
            </a>
            <a
              href="#features"
              className="hover:text-emerald-600 transition-colors"
            >
              Features
            </a>
            <a
              href="#resources"
              className="hover:text-emerald-600 transition-colors"
            >
              Resources
            </a>
            <a
              href="#portals"
              className="hover:text-emerald-600 transition-colors"
            >
              Portals
            </a>
          </div>

          {/* Right Actions (Desktop) */}
          <div className="hidden md:flex items-center gap-4">
            <a
              href="https://github.com/SimpleCyber/project-review"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 hover:border-emerald-500/40 hover:bg-white transition-all group"
              title="View on GitHub"
            >
              <FaGithub
                size={16}
                className="text-slate-700 group-hover:text-slate-900"
              />
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1">
                  <FaStar className="text-amber-500" size={11} />
                  {repoStats.stars}
                </span>
                <span className="text-slate-300">·</span>
                <span className="flex items-center gap-1">
                  <FaCodeBranch className="text-indigo-500" size={11} />
                  {repoStats.forks}
                </span>
              </div>
            </a>

            <div className="h-5 w-[1px] bg-slate-200" />

            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-emerald-600 transition-colors"
            >
              Student Login
            </Link>
            <Link
              href="/admin/login"
              className="px-4 py-2 text-sm font-semibold bg-[#051329] text-white rounded-xl hover:bg-slate-800 transition-all shadow-sm"
            >
              Faculty Portal
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-600">
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-50"
              >
                How It Works
              </a>
              <a
                href="#demo"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-50"
              >
                Live Demo
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-50"
              >
                Features
              </a>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/login"
                className="w-full text-center px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-xl"
              >
                Student Login
              </Link>
              <Link
                href="/admin/login"
                className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#051329] rounded-xl"
              >
                Faculty Portal
              </Link>
            </div>
          </div>
        )}
      </nav>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-14 pb-20 md:pt-20 md:pb-28 overflow-hidden">
          {/* Subtle grid & radial glow background */}
          <div
            className="absolute inset-0 -z-10 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(#cbd5e1 1px, transparent 1px)",
              backgroundSize: "28px 28px",
              maskImage:
                "radial-gradient(ellipse 75% 65% at 50% 35%, black 35%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 75% 65% at 50% 35%, black 35%, transparent 100%)",
            }}
          />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 overflow-hidden pointer-events-none">
            <div className="absolute -top-20 left-1/4 w-96 h-96 bg-emerald-200/35 blur-[120px] rounded-full" />
            <div className="absolute top-20 right-1/5 w-80 h-80 bg-teal-200/30 blur-[120px] rounded-full" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left Copy & CTAs */}
              <div className="lg:col-span-7 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-semibold mb-6 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Open-Source Academic Project Portal
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 tracking-tight leading-[1.08] text-slate-900">
                  Submit, Track &amp; Review{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-500">
                    Final-Year Projects
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
                  A unified academic workspace where students submit synopses,
                  research papers, and GitHub repositories—and faculty review
                  progress, share feedback, and enforce batch deadlines.
                </p>

                <div className="flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start items-center mb-10">
                  <Link
                    href="/register"
                    className="w-full sm:w-auto px-7 py-3.5 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2.5 group"
                  >
                    <span>Get Started as Student</span>
                    <FaArrowRight
                      size={14}
                      className="group-hover:translate-x-0.5 transition-transform"
                    />
                  </Link>
                  <Link
                    href="/admin/login"
                    className="w-full sm:w-auto px-7 py-3.5 bg-white text-slate-800 font-semibold rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-xs flex items-center justify-center gap-2"
                  >
                    <FaUserTie size={15} className="text-slate-600" />
                    <span>Faculty Portal</span>
                  </Link>
                  <a
                    href="#demo"
                    className="w-full sm:w-auto px-4 py-3.5 text-slate-600 hover:text-emerald-600 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <FaPlayCircle size={16} />
                    <span>Watch Demo</span>
                  </a>
                </div>

                {/* Compact capability pills */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2.5 text-xs sm:text-sm font-medium text-slate-500">
                  <span className="flex items-center gap-2">
                    <FaCheckCircle className="text-emerald-500" size={14} />
                    Synopsis &amp; Report PDFs
                  </span>
                  <span className="flex items-center gap-2">
                    <FaCheckCircle className="text-emerald-500" size={14} />
                    GitHub &amp; Live Demo Links
                  </span>
                  <span className="flex items-center gap-2">
                    <FaCheckCircle className="text-emerald-500" size={14} />
                    Batch Deadline Locks
                  </span>
                </div>
              </div>

              {/* Right Custom Animated SVG Illustration */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-[460px]">
                  <svg
                    viewBox="0 0 480 440"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-auto drop-shadow-sm"
                    role="img"
                    aria-label="Animated illustration of ProjectReview connecting student papers, code repositories, and faculty verification"
                  >
                    <defs>
                      <radialGradient id="heroGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="hubGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#051329" />
                        <stop offset="100%" stopColor="#0f294a" />
                      </linearGradient>
                      <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#0d9488" />
                      </linearGradient>
                    </defs>

                    {/* Ambient Glow */}
                    <circle cx="240" cy="220" r="190" fill="url(#heroGlow)" />

                    {/* Outer Orbit Ring */}
                    <g className="animate-orbit-spin">
                      <circle
                        cx="240"
                        cy="220"
                        r="158"
                        stroke="#cbd5e1"
                        strokeWidth="1.5"
                        strokeDasharray="6 8"
                      />
                      <circle cx="240" cy="62" r="5" fill="#10b981" />
                      <circle cx="398" cy="220" r="4" fill="#0ea5e9" />
                      <circle cx="82" cy="220" r="4" fill="#f59e0b" />
                    </g>

                    {/* Inner Static Ring */}
                    <circle
                      cx="240"
                      cy="220"
                      r="105"
                      stroke="#e2e8f0"
                      strokeWidth="1.5"
                    />

                    {/* Animated Data Flow Connectors */}
                    <path
                      d="M122 125 C165 155, 185 180, 210 202"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray="6 6"
                      className="animate-dash-flow"
                    />
                    <path
                      d="M358 125 C315 155, 295 180, 270 202"
                      stroke="#6366f1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray="6 6"
                      className="animate-dash-flow"
                    />
                    <path
                      d="M240 272 L240 326"
                      stroke="#0d9488"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray="6 6"
                      className="animate-dash-flow"
                    />

                    {/* Central Hub Node */}
                    <g>
                      <rect
                        x="188"
                        y="168"
                        width="104"
                        height="104"
                        rx="28"
                        fill="url(#hubGrad)"
                        stroke="#1e293b"
                        strokeWidth="2"
                      />
                      {/* Graduation Cap SVG inside Hub */}
                      <path
                        d="M240 198L208 213L240 228L272 213L240 198Z"
                        fill="#10b981"
                      />
                      <path
                        d="M220 220V234C220 239 229 244 240 244C251 244 260 239 260 234V220L240 230L220 220Z"
                        fill="#34d399"
                        fillOpacity="0.9"
                      />
                      <path
                        d="M268 216V236"
                        stroke="#fbbf24"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="268" cy="238" r="3" fill="#fbbf24" />
                    </g>

                    {/* Floating Node 1: Research Paper / PDF (Top Left) */}
                    <g className="animate-float-slow">
                      <rect
                        x="36"
                        y="48"
                        width="132"
                        height="92"
                        rx="18"
                        fill="#ffffff"
                        stroke="#e2e8f0"
                        strokeWidth="1.5"
                      />
                      <rect x="52" y="64" width="32" height="32" rx="10" fill="#ecfdf5" />
                      {/* Document Icon */}
                      <path
                        d="M63 72H71L75 76V88H63V72Z"
                        stroke="#059669"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                      <path d="M71 72V76H75" stroke="#059669" strokeWidth="2" />
                      <rect x="92" y="68" width="58" height="8" rx="4" fill="#0f172a" />
                      <rect x="92" y="82" width="42" height="6" rx="3" fill="#94a3b8" />
                      <rect x="52" y="108" width="98" height="6" rx="3" fill="#e2e8f0" />
                      <rect x="52" y="120" width="74" height="6" rx="3" fill="#10b981" fillOpacity="0.35" />
                    </g>

                    {/* Floating Node 2: Code & GitHub Repo (Top Right) */}
                    <g className="animate-float-delayed">
                      <rect
                        x="312"
                        y="48"
                        width="132"
                        height="92"
                        rx="18"
                        fill="#ffffff"
                        stroke="#e2e8f0"
                        strokeWidth="1.5"
                      />
                      <rect x="328" y="64" width="32" height="32" rx="10" fill="#eef2ff" />
                      {/* Code Brackets </> */}
                      <path
                        d="M339 75L334 80L339 85M349 75L354 80L349 85M346 73L342 87"
                        stroke="#4f46e5"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="368" y="68" width="58" height="8" rx="4" fill="#0f172a" />
                      <rect x="368" y="82" width="40" height="6" rx="3" fill="#94a3b8" />
                      {/* Git Branch Nodes */}
                      <circle cx="336" cy="116" r="4" fill="#6366f1" />
                      <circle cx="364" cy="116" r="4" fill="#10b981" />
                      <circle cx="392" cy="116" r="4" fill="#6366f1" />
                      <line x1="340" y1="116" x2="360" y2="116" stroke="#cbd5e1" strokeWidth="2" />
                      <line x1="368" y1="116" x2="388" y2="116" stroke="#cbd5e1" strokeWidth="2" />
                    </g>

                    {/* Floating Node 3: Faculty Approval Shield (Bottom Center) */}
                    <g className="animate-float-slow">
                      <rect
                        x="148"
                        y="326"
                        width="184"
                        height="76"
                        rx="18"
                        fill="#ffffff"
                        stroke="#e2e8f0"
                        strokeWidth="1.5"
                      />
                      <circle cx="182" cy="364" r="18" fill="url(#emeraldGrad)" />
                      <path
                        d="M175 364L180 369L190 359"
                        stroke="#ffffff"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="212" y="348" width="96" height="9" rx="4.5" fill="#0f172a" />
                      <rect x="212" y="365" width="72" height="7" rx="3.5" fill="#64748b" fillOpacity="0.6" />
                      <rect x="212" y="379" width="52" height="6" rx="3" fill="#10b981" fillOpacity="0.45" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works / Workflow */}
        <section
          id="workflow"
          className="py-20 bg-white border-y border-slate-200/70"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">
                Simple Workflow
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                From submission to final evaluation
              </h2>
              <p className="text-slate-600 mt-3 text-sm sm:text-base">
                Every milestone is tracked in one place so students and advisors
                always stay aligned.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: "01",
                  title: "Register & Join Batch",
                  desc: "Students create an account and connect to their assigned academic batch.",
                },
                {
                  step: "02",
                  title: "Upload Deliverables",
                  desc: "Submit synopsis, project reports, research papers, GitHub repos, and live URLs.",
                },
                {
                  step: "03",
                  title: "Faculty Review",
                  desc: "Advisors inspect code, read PDFs, and post structured feedback across iterations.",
                },
                {
                  step: "04",
                  title: "Batch Lock & Grade",
                  desc: "Faculty lock submissions per batch at deadlines for fair, transparent evaluation.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-emerald-300 hover:bg-white transition-all"
                >
                  <span className="inline-block font-mono text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-md mb-4">
                    STEP {item.step}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Video Demo Section */}
        <section id="demo" className="py-20 md:py-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">
                Walkthrough
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                See ProjectReview in Action
              </h2>
              <p className="text-slate-600 mt-3 text-sm sm:text-base">
                Watch how students submit projects and how faculty manage batch
                reviews in real time.
              </p>
            </div>

            <div className="relative group">
              <div className="absolute -inset-3 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-[2rem] blur-2xl opacity-10 group-hover:opacity-20 transition-opacity" />
              <div className="relative bg-white p-2 sm:p-3 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden aspect-video">
                <iframe
                  className="w-full h-full rounded-xl sm:rounded-2xl"
                  src="https://www.youtube.com/embed/Cwmsv_LLqT4?si=glR3VdwJ_JL8WWmX"
                  title="ProjectReview System Demo"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section
          id="features"
          className="bg-white py-20 md:py-24 border-y border-slate-200/70"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">
                Core Capabilities
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                Built for academic rigor and speed
              </h2>
              <p className="text-slate-600 mt-3 text-sm sm:text-base">
                Everything needed to coordinate final-year projects without
                scattered emails or lost files.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-[#f8fafc] p-7 rounded-2xl border border-slate-200/80 hover:border-indigo-300 hover:bg-white hover:shadow-lg transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <FaCode size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  Code &amp; Repositories
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Seamlessly link GitHub repositories and live deployment URLs.
                  Faculty can inspect source code and live demos with one click.
                </p>
              </div>

              <div className="bg-[#f8fafc] p-7 rounded-2xl border border-slate-200/80 hover:border-emerald-300 hover:bg-white hover:shadow-lg transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <FaCloudUploadAlt size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  Paper Submissions
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Upload Synopsis, Reports, and Research Papers securely.
                  Handles PDF deliverables and tracks multiple review
                  iterations.
                </p>
              </div>

              <div className="bg-[#f8fafc] p-7 rounded-2xl border border-slate-200/80 hover:border-amber-300 hover:bg-white hover:shadow-lg transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-5 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                  <FaLock size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  Batch Control
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Granular faculty controls to lock or unlock submissions per
                  batch, ensuring fair evaluation and strict deadline
                  compliance.
                </p>
              </div>

              <div className="bg-[#f8fafc] p-7 rounded-2xl border border-slate-200/80 hover:border-teal-300 hover:bg-white hover:shadow-lg transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-5 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                  <FaBell size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  Official Notices
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Broadcast important schedule updates, review dates, and
                  guidelines directly to students inside their dashboard.
                </p>
              </div>

              <div className="bg-[#f8fafc] p-7 rounded-2xl border border-slate-200/80 hover:border-sky-300 hover:bg-white hover:shadow-lg transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-5 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <FaHistory size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  Iteration Tracking
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Keep a clear audit trail of submission updates and status
                  changes from initial synopsis to final defense.
                </p>
              </div>

              <div className="bg-[#f8fafc] p-7 rounded-2xl border border-slate-200/80 hover:border-rose-300 hover:bg-white hover:shadow-lg transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-5 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                  <FaCheckCircle size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  Transparent Status
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Clear review states let students know immediately when their
                  project is pending, needs revision, or is approved.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Project Reference & Black Book Kit (Dodo Payments) */}
        <section id="resources" className="pt-20 md:pt-24 pb-4">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="rounded-3xl bg-gradient-to-br from-[#051329] via-[#081d3d] to-[#051329] text-white border border-slate-800 shadow-2xl overflow-hidden">
              <div className="p-8 sm:p-10 md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-xs font-semibold">
                    <FaBook size={11} />
                    Instant Digital Download · Powered by Dodo Payments
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    Complete Project Reference &amp;{" "}
                    <span className="text-emerald-400">Black Book Kit</span>
                  </h2>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
                    Save weeks of formatting and structuring. Get our curated
                    bundle of academic project templates and reference materials
                    delivered straight to your inbox after checkout.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-sm text-slate-200">
                    {[
                      "Black Book PDF",
                      "Black Book LaTeX Code",
                      "Final Report",
                      "Two Review PPTs",
                      "One Final Review PPT",
                      "One Poster",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2.5">
                        <FaCheckCircle
                          className="text-emerald-400 shrink-0"
                          size={14}
                        />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-7 shadow-xl">
                    <div className="flex items-baseline justify-between mb-4 pb-4 border-b border-slate-100">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                          One-Time Bundle
                        </p>
                        <h3 className="text-lg font-bold text-slate-900">
                          All Digital Files Included
                        </h3>
                      </div>
                      <div className="text-right">
                        <span className="text-3xl font-extrabold text-slate-900">
                          ₹300
                        </span>
                        <p className="text-[11px] text-slate-500">INR</p>
                      </div>
                    </div>

                    {checkoutError && (
                      <div className="alert alert-error mb-4 text-xs">
                        {checkoutError}
                      </div>
                    )}

                    <form onSubmit={handleBuyResources} className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="checkoutEmail"
                          className="label text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Delivery Email (for instant download link)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                            <FaEnvelope size={13} />
                          </span>
                          <input
                            id="checkoutEmail"
                            type="email"
                            placeholder="student@college.edu"
                            className="input !py-2.5 !pl-10 !bg-slate-50/70 !border-slate-200 focus:!bg-white text-sm"
                            value={checkoutEmail}
                            onChange={(e) => setCheckoutEmail(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={checkoutLoading}
                        className="w-full py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {checkoutLoading ? (
                          <div className="spinner" />
                        ) : (
                          <>
                            <span>Buy Reference Kit</span>
                            <FaArrowRight size={13} />
                          </>
                        )}
                      </button>
                    </form>

                    <p className="mt-3.5 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                      <FaShieldAlt className="text-emerald-600" size={11} />
                      <span>
                        Secure checkout &amp; instant file delivery via Dodo
                        Payments
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dual Portal Callout */}
        <section id="portals" className="py-20 md:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Student Card */}
              <div className="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-4">
                    <FaGraduationCap size={13} /> For Students
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3">
                    Submit &amp; Track Your Project
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Register with your batch, upload your synopsis and final
                    report PDFs, link your GitHub repository, and monitor
                    faculty feedback in real time.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/register"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
                  >
                    Create Student Account
                  </Link>
                  <Link
                    href="/login"
                    className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors"
                  >
                    Student Login
                  </Link>
                </div>
              </div>

              {/* Faculty Card */}
              <div className="p-8 rounded-3xl bg-[#051329] text-white shadow-xl flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-semibold mb-4">
                    <FaUserTie size={13} /> For Faculty &amp; Admins
                  </div>
                  <h3 className="text-2xl font-bold mb-3">
                    Manage Batches &amp; Reviews
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">
                    Review student submissions in one organized queue, publish
                    batch-wide notices, and lock or unlock submission windows on
                    schedule.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/admin/login"
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-400 transition-colors inline-flex items-center gap-2"
                  >
                    <span>Open Faculty Portal</span>
                    <FaArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-10 px-4 sm:px-6 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <FaGraduationCap size={16} />
            </div>
            <span className="font-bold text-slate-800">
              ProjectReview System
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm font-medium text-slate-500">
            <Link
              href="/login"
              className="hover:text-emerald-600 transition-colors"
            >
              Student Login
            </Link>
            <Link
              href="/register"
              className="hover:text-emerald-600 transition-colors"
            >
              Register
            </Link>
            <Link
              href="/admin/login"
              className="hover:text-slate-900 transition-colors"
            >
              Faculty Login
            </Link>
            <Link
              href="/privacy"
              className="hover:text-emerald-600 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-emerald-600 transition-colors"
            >
              Terms &amp; Conditions
            </Link>
            <a
              href="https://github.com/SimpleCyber/project-review"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-600 transition-colors"
            >
              GitHub
            </a>
          </div>

          <p className="text-xs text-slate-400">
            © 2026 Academic Excellence Initiative. Built for Transparency.
          </p>
        </div>
      </footer>
    </div>
  );
}
