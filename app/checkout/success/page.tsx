"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaEnvelopeOpenText,
  FaArrowLeft,
  FaGraduationCap,
  FaDownload,
} from "react-icons/fa";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status");
  const paymentId = searchParams.get("payment_id");
  const email = searchParams.get("email");

  const isFailed =
    status === "failed" || status === "cancelled" || status === "canceled";

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <FaGraduationCap size={18} />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              ProjectReview
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors"
          >
            <FaArrowLeft size={12} />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-900/5 p-7 sm:p-10 text-center animate-fade-in">
          {isFailed ? (
            <>
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
                <FaExclamationTriangle size={28} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                Payment Not Completed
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mb-6 leading-relaxed">
                Your payment was cancelled or could not be processed. No charge
                was made.
              </p>
              <Link
                href="/#resources"
                className="btn btn-primary w-full !py-3 !rounded-xl font-bold"
              >
                Try Again
              </Link>
            </>
          ) : (
            <>
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <FaCheckCircle size={30} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                Payment Successful!
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mb-6 leading-relaxed">
                Thank you for purchasing the{" "}
                <strong className="text-slate-900">
                  Project Reference &amp; Black Book Kit
                </strong>
                . Your digital files entitlement has been unlocked.
              </p>

              <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-5 text-left space-y-3 mb-7">
                <div className="flex items-start gap-3">
                  <FaEnvelopeOpenText
                    className="text-emerald-600 mt-0.5 shrink-0"
                    size={16}
                  />
                  <div className="text-xs sm:text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">
                      Check your email for instant download links
                    </p>
                    <p className="mt-0.5">
                      Dodo Payments has dispatched your receipt and direct
                      download links for the PPTs, Black Book, LaTeX PDF, Final
                      Report &amp; Poster
                      {email ? ` to ${email}` : ""}.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FaDownload
                    className="text-emerald-600 mt-0.5 shrink-0"
                    size={15}
                  />
                  <p className="text-xs sm:text-sm text-slate-600">
                    Hosted download links are secured via short-lived presigned
                    URLs and can also be re-accessed anytime from your Dodo
                    Payments receipt email.
                  </p>
                </div>
                {paymentId && (
                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
                    <span>Payment Reference</span>
                    <span className="font-mono font-semibold text-slate-700">
                      {paymentId}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/"
                  className="btn btn-primary flex-1 !py-3 !rounded-xl font-bold"
                >
                  Return to Home
                </Link>
                <Link
                  href="/register"
                  className="btn btn-secondary flex-1 !py-3 !rounded-xl font-semibold"
                >
                  Register Group
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
          <div className="spinner text-emerald-600" />
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
