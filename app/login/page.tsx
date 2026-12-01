"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, getDocs, orderBy } from "firebase/firestore";
import { Batch } from "@/lib/types";
import BatchGroupSelector from "@/components/BatchGroupSelector";
import {
  FaGraduationCap,
  FaLock,
  FaArrowLeft,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
} from "react-icons/fa";

export default function StudentLoginPage() {
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [semester, setSemester] = useState<number>(1);
  const [groupId, setGroupId] = useState("B1");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [batches, setBatches] = useState<Batch[]>([]);
  const [fetchingBatches, setFetchingBatches] = useState(true);
  const [availableGroups, setAvailableGroups] = useState<string[]>([
    "B1",
    "B2",
    "B3",
    "B4",
    "B5",
  ]);

  const { login, user, isAdmin, loading: authLoading } = useAuth();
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

  useEffect(() => {
    async function fetchBatches() {
      try {
        const q = query(
          collection(db, "batches"),
          orderBy("year", "desc"),
          orderBy("batchNumber", "asc")
        );
        const snapshot = await getDocs(q);
        const batchData = snapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as Batch)
        );
        setBatches(batchData);
        if (batchData.length > 0) {
          setYear(batchData[0].year);
          setSemester(batchData[0].batchNumber);
          updateGroupsForBatch(batchData[0]);
        }
      } catch (err) {
        console.error("Error fetching batches:", err);
      } finally {
        setFetchingBatches(false);
      }
    }
    fetchBatches();
  }, []);

  const updateGroupsForBatch = (batch: Batch) => {
    const count = batch.maxGroups || 6;
    const groups = Array.from({ length: count }, (_, i) => `B${i + 1}`);
    setAvailableGroups(groups);
    setGroupId(groups[0]);
  };

  // When year or semester changes, find the matching batch and update groups
  useEffect(() => {
    const matchingBatch = batches.find(
      (b) => b.year === year && b.batchNumber === semester
    );
    if (matchingBatch) {
      updateGroupsForBatch(matchingBatch);
    }
  }, [year, semester, batches]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(year, semester, groupId, password);
      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Invalid credentials. Please check your group number and password.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-slate-900">
      {/* Left Side - Dark Cover */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#051329] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.18),_transparent_60%)] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-semibold mb-6">
              Student Workspace
            </div>
            <h1 className="text-4xl xl:text-5xl font-extrabold mb-5 leading-[1.12] tracking-tight">
              Your Project Hub,{" "}
              <span className="text-emerald-400">Simplified.</span>
            </h1>
            <p className="text-slate-300 text-base leading-relaxed mb-8">
              Access your team&apos;s workspace to upload synopses and final
              reports, link GitHub repositories, and track faculty review
              feedback.
            </p>

            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Submit PDF synopses, reports &amp; research papers</span>
              </div>
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Track review iterations &amp; approval status</span>
              </div>
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Receive official batch notices &amp; deadlines</span>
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
        <div className="w-full max-w-[460px] animate-fade-in">
          <div className="flex items-center justify-between mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-600 transition-colors"
            >
              <FaArrowLeft size={12} />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/admin/login"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              Faculty Portal →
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
            {/* Header matching Faculty Portal */}
            <div className="flex items-center gap-3.5 mb-7">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-600 shrink-0">
                <FaGraduationCap size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Student Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Choose your batch &amp; group to access your workspace
                </p>
              </div>
            </div>

            {error && <div className="alert alert-error mb-6">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
              <BatchGroupSelector
                batches={batches}
                fetchingBatches={fetchingBatches}
                year={year}
                onYearChange={setYear}
                semester={semester}
                onSemesterChange={setSemester}
                groupId={groupId}
                onGroupChange={setGroupId}
                availableGroups={availableGroups}
              />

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
                className="btn btn-primary w-full !py-3 mt-2 !rounded-xl font-bold"
                disabled={loading || fetchingBatches}
              >
                {loading ? <div className="spinner" /> : "Access Student Panel"}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-slate-100 text-center text-sm">
              <span className="text-slate-500">
                Don&apos;t have a group account?{" "}
              </span>
              <Link
                href="/register"
                className="text-emerald-600 font-bold hover:underline"
              >
                Register group
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
