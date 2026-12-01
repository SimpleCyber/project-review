"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import {
  FaBook,
  FaCheckCircle,
  FaEnvelope,
  FaArrowRight,
  FaShieldAlt,
  FaFilePdf,
  FaFilePowerpoint,
  FaCode,
  FaImage,
} from "react-icons/fa";

export default function StudentResourcesPage() {
  const { studentData } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/dodo/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: studentData?.name,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.checkout_url) {
        throw new Error(data.error || "Unable to start checkout.");
      }
      window.location.href = data.checkout_url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  };

  const deliverables = [
    {
      icon: <FaFilePdf className="text-rose-600" size={16} />,
      title: "Black Book PDF",
      desc: "Compiled reference PDF showing exact academic formatting.",
    },
    {
      icon: <FaCode className="text-indigo-600" size={16} />,
      title: "Black Book LaTeX Code",
      desc: "Ready-to-customize LaTeX source code for your final Black Book.",
    },
    {
      icon: <FaCheckCircle className="text-emerald-600" size={16} />,
      title: "Final Report",
      desc: "Complete final project report template ready for submission.",
    },
    {
      icon: <FaFilePowerpoint className="text-amber-600" size={16} />,
      title: "Two Review PPTs",
      desc: "Two structured presentation decks for milestone project reviews.",
    },
    {
      icon: <FaFilePowerpoint className="text-teal-600" size={16} />,
      title: "One Final Review PPT",
      desc: "Final defense presentation slide deck for your final evaluation.",
    },
    {
      icon: <FaImage className="text-sky-600" size={16} />,
      title: "One Poster",
      desc: "High-impact academic exhibition poster template.",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold mb-3">
          <FaBook size={11} />
          Student Resource Bundle
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Project Reference &amp; Black Book Kit
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1">
          Get instant access to all reference templates, LaTeX Black Book files,
          PPTs, and posters for your final-year project.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Included Items */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            What&apos;s Included in This Bundle
          </h2>
          <div className="space-y-3">
            {deliverables.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60"
              >
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0 mt-0.5">
                  {item.icon}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Checkout Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-lg p-6 sm:p-7">
          <div className="flex items-baseline justify-between mb-5 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                One-Time Purchase
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                Digital Files Bundle
              </h2>
            </div>
            <div className="text-right">
              <span className="text-3xl font-extrabold text-slate-900">
                ₹300
              </span>
              <p className="text-[11px] text-slate-500">INR</p>
            </div>
          </div>

          {error && <div className="alert alert-error mb-4 text-xs">{error}</div>}

          <form onSubmit={handlePurchase} className="space-y-4">
            <div>
              <label
                htmlFor="studentResourceEmail"
                className="label text-xs font-semibold text-slate-700 mb-1.5"
              >
                Delivery Email (Dodo sends download links here)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <FaEnvelope size={13} />
                </span>
                <input
                  id="studentResourceEmail"
                  type="email"
                  placeholder="your-email@college.edu"
                  className="input !py-2.5 !pl-10 !bg-slate-50/70 !border-slate-200 focus:!bg-white text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full !py-3.5 !rounded-xl font-bold flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="spinner" />
              ) : (
                <>
                  <span>Buy Reference Kit</span>
                  <FaArrowRight size={13} />
                </>
              )}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-slate-500 flex items-center justify-center gap-1.5 text-center">
            <FaShieldAlt className="text-emerald-600 shrink-0" size={11} />
            <span>
              Secure checkout &amp; instant download link via Dodo Payments
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
