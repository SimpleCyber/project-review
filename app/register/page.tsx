"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import BatchGroupSelector from "@/components/BatchGroupSelector";
import {
  FaGraduationCap,
  FaUser,
  FaLock,
  FaArrowLeft,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
} from "react-icons/fa";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  getDocs,
  orderBy,
  where,
  limit,
} from "firebase/firestore";
import { Batch } from "@/lib/types";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [semester, setSemester] = useState<number>(1);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [availableGroups, setAvailableGroups] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchingBatches, setFetchingBatches] = useState(true);

  const { register, user, isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(isAdmin ? "/admin" : "/dashboard");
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
          setBatchId(batchData[0].id);
          setYear(batchData[0].year);
          setSemester(batchData[0].batchNumber);
        }
      } catch (err) {
        console.error("Error fetching batches:", err);
      } finally {
        setFetchingBatches(false);
      }
    }
    fetchBatches();
  }, []);

  const handleYearChange = (newYear: number) => {
    setYear(newYear);
    const hasCurrentSem = batches.some(
      (b) => b.year === newYear && b.batchNumber === semester
    );
    if (!hasCurrentSem) {
      const firstForYear = batches
        .filter((b) => b.year === newYear)
        .sort((a, b) => a.batchNumber - b.batchNumber)[0];
      if (firstForYear) {
        setSemester(firstForYear.batchNumber);
      }
    }
  };

  // When year or semester changes, find the matching batch and show ONLY unregistered groups
  useEffect(() => {
    const matchingBatch =
      batches.find((b) => b.year === year && b.batchNumber === semester) ||
      batches
        .filter((b) => b.year === year)
        .sort((a, b) => a.batchNumber - b.batchNumber)[0];
    if (!matchingBatch) {
      setBatchId("");
      setAvailableGroups([]);
      setGroupId("");
      return;
    }

    setBatchId(matchingBatch.id);

    async function fetchUnregisteredGroups(batch: Batch) {
      try {
        const count = batch.maxGroups || 6;
        const allGroups = Array.from({ length: count }, (_, i) => `B${i + 1}`);
        const q = query(
          collection(db, "students"),
          where("batchId", "==", batch.id)
        );
        const snap = await getDocs(q);
        const taken = new Set(
          snap.docs.map((d) => String(d.data().groupId || ""))
        );
        const unregistered = allGroups.filter((g) => !taken.has(g));
        setAvailableGroups(unregistered);
        setGroupId((prev) =>
          unregistered.includes(prev) ? prev : unregistered[0] || ""
        );
      } catch (err) {
        console.error("Error fetching unregistered groups:", err);
      }
    }

    fetchUnregisteredGroups(matchingBatch);
  }, [year, semester, batches]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      return setError("Passwords do not match.");
    }

    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    if (!batchId) {
      return setError(
        "Please select a semester. If no semesters exist, please wait for faculty setup."
      );
    }

    if (!groupId) {
      return setError("No unregistered group is available to register.");
    }

    setLoading(true);

    try {
      // Double-check group is still unregistered in this batch
      const checkQuery = query(
        collection(db, "students"),
        where("batchId", "==", batchId),
        where("groupId", "==", groupId),
        limit(1)
      );
      const checkSnap = await getDocs(checkQuery);
      if (!checkSnap.empty) {
        throw new Error(
          `Group ${groupId} is already registered for this semester.`
        );
      }

      await register(password, name, groupId, batchId, year, semester);
      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Registration failed. This group may already be registered.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-slate-900">
      {/* Left Side - Dark Cover */}
      <div className="hidden lg:flex lg:w-1/2 lg:fixed lg:inset-y-0 lg:left-0 bg-[#051329] text-white flex-col justify-between p-12 overflow-hidden">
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
              Group Registration
            </div>
            <h1 className="text-4xl xl:text-5xl font-extrabold mb-5 leading-[1.12] tracking-tight">
              Start Your{" "}
              <span className="text-emerald-400">Capstone Journey.</span>
            </h1>
            <p className="text-slate-300 text-base leading-relaxed mb-8">
              Register your project group once to manage all deliverables—from
              initial synopsis to final research paper and source code.
            </p>

            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>One shared workspace per project group</span>
              </div>
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Direct PDF &amp; GitHub repository submissions</span>
              </div>
              <div className="flex items-center gap-3">
                <FaCheckCircle className="text-emerald-400 shrink-0" />
                <span>Real-time faculty review updates</span>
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
      <div className="w-full lg:w-1/2 lg:ml-[50%] flex flex-col items-center justify-center p-6 sm:p-10 min-h-screen">
        <div className="w-full max-w-[480px] animate-fade-in py-4">
          <div className="flex items-center justify-between mb-6">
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
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-600 shrink-0">
                <FaGraduationCap size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Register your group
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Only unregistered group numbers are shown below
                </p>
              </div>
            </div>

            {error && <div className="alert alert-error mb-6">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  className="label text-xs font-semibold text-slate-700 mb-1.5"
                  htmlFor="name"
                >
                  Group / Team Name
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <FaUser size={13} />
                  </span>
                  <input
                    id="name"
                    type="text"
                    placeholder="e.g. Team Alpha or Group 15"
                    className="input !py-2.5 !pl-10 !bg-slate-50/70 !border-slate-200 focus:!bg-white"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <BatchGroupSelector
                batches={batches}
                fetchingBatches={fetchingBatches}
                year={year}
                onYearChange={handleYearChange}
                semester={semester}
                onSemesterChange={setSemester}
                groupId={groupId}
                onGroupChange={setGroupId}
                availableGroups={availableGroups}
                emptyGroupsText="All groups in this semester are already registered"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    className="label text-xs font-semibold text-slate-700 mb-1.5"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <FaLock size={13} />
                    </span>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      className="input !py-2.5 !pl-10 !pr-10 !bg-slate-50/70 !border-slate-200 focus:!bg-white"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <FaEyeSlash size={14} />
                      ) : (
                        <FaEye size={14} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    className="label text-xs font-semibold text-slate-700 mb-1.5"
                    htmlFor="confirmPassword"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <FaLock size={13} />
                    </span>
                    <input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      className="input !py-2.5 !pl-10 !bg-slate-50/70 !border-slate-200 focus:!bg-white"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-full !py-3 mt-2 !rounded-xl font-bold"
                disabled={
                  loading || fetchingBatches || availableGroups.length === 0
                }
              >
                {loading ? (
                  <div className="spinner mx-auto" />
                ) : (
                  "Create Group Account"
                )}
              </button>
            </form>

            <p className="mt-4 text-[11px] text-center text-slate-400">
              By registering, you agree to our{" "}
              <Link href="/terms" className="text-slate-600 hover:underline">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-slate-600 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm">
              <span className="text-slate-500">Already have an account? </span>
              <Link
                href="/login"
                className="text-emerald-600 font-bold hover:underline"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
