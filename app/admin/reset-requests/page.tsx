"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { PasswordResetRequest } from "@/lib/types";
import {
  FaKey,
  FaUserSlash,
  FaTimes,
  FaCheckCircle,
} from "react-icons/fa";
import ConfirmationModal from "@/components/ConfirmationModal";

export default function ResetRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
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
      const q = query(
        collection(db, "passwordResetRequests"),
        where("status", "==", "pending")
      );
      const snap = await getDocs(q);
      const data = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as PasswordResetRequest))
        .sort((a, b) => b.createdAt - a.createdAt);
      setRequests(data);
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
        : { error: `Server error (${res.status}). Check Vercel environment variables (FIREBASE_SERVICE_ACCOUNT_KEY / FIREBASE_CLIENT_EMAIL).` };
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset password.");
      }

      setSuccessMsg(
        `Password updated for Group ${resetTarget.groupId} (${resetTarget.studentName}). Share the new password with the group.`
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
        : { error: `Server error (${res.status}). Check Vercel environment variables (FIREBASE_SERVICE_ACCOUNT_KEY / FIREBASE_CLIENT_EMAIL).` };
      if (!res.ok) {
        throw new Error(data.error || "Failed to reallocate group.");
      }

      setSuccessMsg(
        `Group ${reallocateTarget.groupId} has been reallocated to unregistered. The student can now register again.`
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

  const handleDismiss = async (requestId: string) => {
    try {
      await updateDoc(doc(db, "passwordResetRequests", requestId), {
        status: "dismissed",
        resolvedAt: Date.now(),
      });
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      console.error("Failed to dismiss request:", err);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Password Reset Requests</h1>
        <p className="text-secondary">
          Review student password reset requests—set a new password manually or
          reallocate the group back to unregistered.
        </p>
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
      ) : requests.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <FaCheckCircle size={22} />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            All Caught Up
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            There are no pending password reset requests right now.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="glass-card p-5 sm:p-6 border-l-4 border-l-amber-500 flex flex-col md:flex-row md:items-center justify-between gap-4"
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
                </div>
                {req.reason && (
                  <p className="text-sm text-slate-600 mt-1.5">
                    Note: &ldquo;{req.reason}&rdquo;
                  </p>
                )}
                <p className="text-xs text-slate-400 mt-1.5">
                  Requested {new Date(req.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(req);
                    setNewPassword("");
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FaKey size={11} /> Reset Password
                </button>
                <button
                  type="button"
                  onClick={() => setReallocateTarget(req)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FaUserSlash size={11} /> Reallocate to Unregistered
                </button>
                <button
                  type="button"
                  onClick={() => handleDismiss(req.id)}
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
