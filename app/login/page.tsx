"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  getDocs,
  orderBy,
  where,
  addDoc,
} from "firebase/firestore";
import { Batch, Student } from "@/lib/types";
import BatchGroupSelector from "@/components/BatchGroupSelector";
import {
  FaGraduationCap,
  FaLock,
  FaArrowLeft,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
  FaKey,
} from "react-icons/fa";

function sortGroupIds(ids: string[]): string[] {
  return [...ids].sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ""), 10) || 0;
    const numB = parseInt(b.replace(/\D/g, ""), 10) || 0;
    return numA - numB || a.localeCompare(b);
  });
}

export default function StudentLoginPage() {
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [semester, setSemester] = useState<number>(1);
  const [groupId, setGroupId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [batches, setBatches] = useState<Batch[]>([]);
  const [fetchingBatches, setFetchingBatches] = useState(true);
  const [registeredStudents, setRegisteredStudents] = useState<Student[]>([]);
  const [availableGroups, setAvailableGroups] = useState<string[]>([]);

  // Forgot Password / Reset Request state
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetReason, setResetReason] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState("");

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

  const matchingBatch =
    batches.find((b) => b.year === year && b.batchNumber === semester) ||
    batches
      .filter((b) => b.year === year)
      .sort((a, b) => a.batchNumber - b.batchNumber)[0];

  // Fetch ONLY registered groups for the selected batch
  useEffect(() => {
    async function fetchRegisteredGroups() {
      if (!matchingBatch) {
        setRegisteredStudents([]);
        setAvailableGroups([]);
        setGroupId("");
        return;
      }
      try {
        const q = query(
          collection(db, "students"),
          where("batchId", "==", matchingBatch.id)
        );
        const snap = await getDocs(q);
        const students = snap.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as Student)
        );
        setRegisteredStudents(students);
        const groupIds = sortGroupIds(students.map((s) => s.groupId));
        setAvailableGroups(groupIds);
        setGroupId((prev) =>
          groupIds.includes(prev) ? prev : groupIds[0] || ""
        );
      } catch (err) {
        console.error("Error fetching registered groups:", err);
      }
    }
    fetchRegisteredGroups();
  }, [matchingBatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupId) {
      setError("Please select a registered group.");
      return;
    }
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

  const handleSubmitResetRequest = async () => {
    if (!matchingBatch || !groupId) return;
    setError("");
    setResetSuccess("");
    setResetLoading(true);

    try {
      const student = registeredStudents.find((s) => s.groupId === groupId);
      if (!student) {
        throw new Error("Could not find registration details for this group.");
      }

      // Check for existing pending request
      const existingQ = query(
        collection(db, "passwordResetRequests"),
        where("batchId", "==", matchingBatch.id),
        where("groupId", "==", groupId),
        where("status", "==", "pending")
      );
      const existingSnap = await getDocs(existingQ);
      if (!existingSnap.empty) {
        setResetSuccess(
          `A reset request for Group ${groupId} is already pending admin review.`
        );
        setShowResetBox(false);
        return;
      }

      const trimmedReason = resetReason.trim();
      await addDoc(collection(db, "passwordResetRequests"), {
        batchId: matchingBatch.id,
        batchName: matchingBatch.name,
        year,
        semester,
        groupId,
        studentId: student.id,
        studentName: student.name,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
        status: "pending",
        createdAt: Date.now(),
      });

      setResetReason("");
      setShowResetBox(false);
      setResetSuccess(
        `Reset request sent for Group ${groupId} (${year}–${year + 1}, Sem ${semester}). Once the admin resets your password or reallocates the group, you can sign in or register again.`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to submit reset request."
      );
    } finally {
      setResetLoading(false);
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
            <div className="flex items-center gap-3.5 mb-7">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-600 shrink-0">
                <FaGraduationCap size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Student Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Choose your registered group to access your workspace
                </p>
              </div>
            </div>

            {error && <div className="alert alert-error mb-5">{error}</div>}
            {resetSuccess && (
              <div className="alert alert-success mb-5 text-xs leading-relaxed">
                {resetSuccess}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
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
                emptyGroupsText="No registered groups in this semester yet"
              />

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    className="label !mb-0 text-xs font-semibold text-slate-700"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  {groupId && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetBox((prev) => !prev);
                        setError("");
                      }}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <FaKey size={10} />
                      <span>Forgot Password?</span>
                    </button>
                  )}
                </div>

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

              {/* Inline Forgot Password Request Box */}
              {showResetBox && groupId && (
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-3 animate-fade-in">
                  <div>
                    <p className="text-xs font-bold text-amber-900">
                      Request Password Reset / Group Reallocation
                    </p>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      For <strong>Group {groupId}</strong> ({year}–{year + 1},
                      Sem {semester}). The admin can reset your password or
                      release this group slot so you can register again.
                    </p>
                  </div>
                  <input
                    type="text"
                    placeholder="Optional note (e.g. your name or contact)"
                    className="input !py-2 !text-xs !bg-white !border-amber-200"
                    value={resetReason}
                    onChange={(e) => setResetReason(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSubmitResetRequest}
                      disabled={resetLoading}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {resetLoading ? "Sending..." : "Send Request to Admin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowResetBox(false)}
                      className="py-2 px-3 rounded-xl bg-white border border-amber-200 text-amber-900 text-xs font-semibold hover:bg-amber-100/50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary w-full !py-3 mt-2 !rounded-xl font-bold"
                disabled={
                  loading || fetchingBatches || availableGroups.length === 0
                }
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
