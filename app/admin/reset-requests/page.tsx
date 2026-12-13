"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import {
  collection,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { PasswordResetRequest } from "@/lib/types";
import {
  FaKey,
  FaUserSlash,
  FaTimes,
  FaCheckCircle,
  FaHistory,
} from "react-icons/fa";
import ConfirmationModal from "@/components/ConfirmationModal";

export default function ResetRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [historyRequests, setHistoryRequests] = useState<
    PasswordResetRequest[]
  >([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Reset Password Modal State
  const [resetTarget, setResetTarget] = useState<PasswordResetRequest | null>(
    null
  );
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  // Reallocate Confirmation State
  const [reallocateTarget, setReallocateTarget] =
    useState<PasswordResetRequest | null>(null);
  const [reallocating, setReallocating] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "passwordResetRequests"));
      const all = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as PasswordResetRequest)
      );

      const pending = all
        .filter((r) => r.status === "pending")
        .sort((a, b) => b.createdAt - a.createdAt);

      const history = all
        .filter((r) => r.status === "resolved" || r.status === "dismissed")
        .sort(
          (a, b) =>
            (b.resolvedAt || b.createdAt) - (a.resolvedAt || a.createdAt)
        );

      setRequests(pending);
      setHistoryRequests(history);
    } catch (err) {
      console.error("Error fetching reset requests:", err);
      setError("Failed to load password reset requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !user) return;
    setError("");
    setSuccessMsg("");
    setResetting(true);

    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/students/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentId: resetTarget.studentId,
          newPassword,
          requestId: resetTarget.id,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : {
            error: `Server error (${res.status}). Check Vercel environment variables (FIREBASE_SERVICE_ACCOUNT_KEY / FIREBASE_CLIENT_EMAIL).`,
          };
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset password.");
      }

      const target = resetTarget;
      setRequests((prev) => prev.filter((r) => r.id !== target.id));
      setHistoryRequests((prev) => [
        {
          ...target,
          status: "resolved",
          resolvedAction: "password_reset",
          resolvedAt: Date.now(),
        },
        ...prev,
      ]);

      setSuccessMsg(
        `Password updated for Group ${target.groupId} (${target.studentName}). Share the new password with the group.`
      );
      setResetTarget(null);
      setNewPassword("");
      await fetchRequests();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to reset password."
      );
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmReallocate = async () => {
    if (!reallocateTarget || !user) return;
    setError("");
    setSuccessMsg("");
    setReallocating(true);

    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/students/delete-group", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentId: reallocateTarget.studentId,
          batchId: reallocateTarget.batchId,
          groupId: reallocateTarget.groupId,
          requestId: reallocateTarget.id,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : {
            error: `Server error (${res.status}). Check Vercel environment variables (FIREBASE_SERVICE_ACCOUNT_KEY / FIREBASE_CLIENT_EMAIL).`,
          };
      if (!res.ok) {
        throw new Error(data.error || "Failed to reallocate group.");
      }

      const target = reallocateTarget;
      setRequests((prev) => prev.filter((r) => r.id !== target.id));
      setHistoryRequests((prev) => [
        {
          ...target,
          status: "resolved",
          resolvedAction: "reallocated",
          resolvedAt: Date.now(),
        },
        ...prev,
      ]);

      setSuccessMsg(
        `Group ${target.groupId} has been reallocated to unregistered. The student can now register again.`
      );
      setReallocateTarget(null);
      await fetchRequests();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to reallocate group."
      );
    } finally {
      setReallocating(false);
    }
  };

  const handleDismiss = async (req: PasswordResetRequest) => {
    try {
      await updateDoc(doc(db, "passwordResetRequests", req.id), {
        status: "dismissed",
        resolvedAt: Date.now(),
      });
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
      setHistoryRequests((prev) => [
        { ...req, status: "dismissed", resolvedAt: Date.now() },
        ...prev,
      ]);
    } catch (err) {
      console.error("Failed to dismiss request:", err);
    }
  };

  const handleDismissHistory = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, "passwordResetRequests", requestId));
      setHistoryRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      console.error("Failed to remove history item:", err);
    }
  };

  const displayedList = showHistory ? historyRequests : requests;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Password Reset Requests</h1>
          <p className="text-secondary">
            {showHistory
              ? "History of previously resolved and dismissed password reset requests."
              : "Review student password reset requests—set a new password manually or reallocate the group back to unregistered."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer self-start sm:self-auto ${
            showHistory
              ? "bg-[#051329] text-white border-[#051329] shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-700"
          }`}
          title={showHistory ? "Back to Pending Requests" : "View Request History"}
        >
          <FaHistory size={14} />
          <span>{showHistory ? "Pending Requests" : "History"}</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              showHistory
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {showHistory ? requests.length : historyRequests.length}
          </span>
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {loading ? (
        <div className="space-y-4">
          {Array(3)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="glass-card h-24 skeleton" />
            ))}
        </div>
      ) : displayedList.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            {showHistory ? <FaHistory size={20} /> : <FaCheckCircle size={22} />}
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {showHistory ? "No History Yet" : "All Caught Up"}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {showHistory
              ? "Resolved and dismissed password reset requests will appear here."
              : "There are no pending password reset requests right now."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedList.map((req) => (
            <div
              key={req.id}
              className={`glass-card p-5 sm:p-6 border-l-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                showHistory ? "border-l-slate-300" : "border-l-amber-500"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#051329] text-white text-xs font-bold">
                    {req.groupId}
                  </span>
                  <span className="font-bold text-slate-900 text-base">
                    {req.studentName}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    • {req.batchName}
                  </span>
                  {showHistory && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        req.status === "dismissed"
                          ? "bg-slate-100 text-slate-600"
                          : req.resolvedAction === "reallocated"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {req.status === "dismissed"
                        ? "Dismissed"
                        : req.resolvedAction === "reallocated"
                        ? "Reallocated"
                        : "Password Reset"}
                    </span>
                  )}
                </div>
                {req.reason && (
                  <p className="text-sm text-slate-600 mt-1.5">
                    Note: &ldquo;{req.reason}&rdquo;
                  </p>
                )}
                <p className="text-xs text-slate-400 mt-1.5">
                  Requested {new Date(req.createdAt).toLocaleString()}
                  {showHistory && req.resolvedAt
                    ? ` • Processed ${new Date(req.resolvedAt).toLocaleString()}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  disabled={showHistory}
                  onClick={() => {
                    if (showHistory) return;
                    setResetTarget(req);
                    setNewPassword("");
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    showHistory
                      ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  }`}
                >
                  <FaKey size={11} /> Reset Password
                </button>
                <button
                  type="button"
                  disabled={showHistory}
                  onClick={() => {
                    if (showHistory) return;
                    setReallocateTarget(req);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    showHistory
                      ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                      : "bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                  }`}
                >
                  <FaUserSlash size={11} /> Reallocate to Unregistered
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showHistory
                      ? handleDismissHistory(req.id)
                      : handleDismiss(req)
                  }
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmResetPassword}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <FaKey className="text-emerald-600" /> Reset Password
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <FaTimes size={16} />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Set a new password for{" "}
              <strong>Group {resetTarget.groupId}</strong> (
              {resetTarget.studentName}). Share this password with the group.
            </p>
            <div>
              <label className="label text-xs font-semibold text-slate-700">
                New Password (min 6 characters)
              </label>
              <input
                type="text"
                className="input !py-2.5"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="btn btn-primary btn-sm"
              >
                {resetting ? "Saving..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reallocate Group Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(reallocateTarget)}
        title={`Reallocate Group ${reallocateTarget?.groupId}?`}
        message={`This will delete the login account for "${reallocateTarget?.studentName}" (Group ${reallocateTarget?.groupId}) and make Group ${reallocateTarget?.groupId} available as unregistered on the Register page.${reallocating ? " Processing..." : ""}`}
        onConfirm={handleConfirmReallocate}
        onCancel={() => setReallocateTarget(null)}
      />
    </div>
  );
}
