import Link from "next/link";
import { FaGraduationCap, FaArrowLeft, FaFileContract } from "react-icons/fa";

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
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

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10 md:p-12 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-4">
            <FaFileContract size={12} />
            Platform Guidelines
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-slate-500 mb-8 pb-6 border-b border-slate-100">
            Last updated: December 1, 2026
          </p>

          <div className="space-y-8 text-slate-600 text-sm sm:text-base leading-relaxed">
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing or using ProjectReview, you agree to comply with
                these Terms &amp; Conditions and your institution&apos;s
                academic integrity policies.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                2. Student Responsibilities
              </h2>
              <ul className="list-disc pl-5 mt-2 space-y-1.5">
                <li>
                  Ensure your group registers under the correct academic year,
                  semester, and assigned group number.
                </li>
                <li>
                  Submit original work—including synopses, project reports,
                  research papers, and source code—free from plagiarism.
                </li>
                <li>
                  Keep your group password confidential and submit deliverables
                  before faculty-enforced batch deadlines.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                3. Batch Locks &amp; Deadlines
              </h2>
              <p>
                Faculty administrators may lock or unlock project submissions for
                any batch at their discretion. Once a batch is locked, students
                cannot modify or upload new deliverables until unlocked by an
                administrator.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                4. Acceptable Use
              </h2>
              <p>
                Users must not attempt to bypass authentication, access other
                groups&apos; workspaces, upload malicious files, or disrupt
                platform availability.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                5. Changes to Terms
              </h2>
              <p>
                These terms may be updated periodically to reflect institutional
                or platform improvements. Continued use of ProjectReview
                constitutes acceptance of the revised terms.
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 bg-white border-t border-slate-200/80 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <span>© 2026 ProjectReview System.</span>
          <div className="flex gap-6 font-medium">
            <Link
              href="/privacy"
              className="hover:text-emerald-600 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-emerald-600 font-semibold">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
