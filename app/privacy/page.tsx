import Link from "next/link";
import { FaGraduationCap, FaArrowLeft, FaShieldAlt } from "react-icons/fa";

export default function PrivacyPolicyPage() {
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
            <FaShieldAlt size={12} />
            Legal &amp; Data Protection
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500 mb-8 pb-6 border-b border-slate-100">
            Last updated: December 1, 2026
          </p>

          <div className="space-y-8 text-slate-600 text-sm sm:text-base leading-relaxed">
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                1. Information We Collect
              </h2>
              <p>
                ProjectReview collects only the information necessary to manage
                academic project submissions and faculty reviews. This includes:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1.5">
                <li>
                  <strong>Student &amp; Group Details:</strong> Group or team
                  name, academic year, semester, batch identifier, and group
                  number.
                </li>
                <li>
                  <strong>Faculty Credentials:</strong> Institutional email
                  address and authentication metadata for authorized reviewers.
                </li>
                <li>
                  <strong>Project Deliverables:</strong> Uploaded PDF
                  documents (synopses, reports, research papers), GitHub
                  repository URLs, and live deployment links.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                2. How We Use Your Information
              </h2>
              <p>
                Collected data is used strictly for academic administration,
                including verifying group registrations, facilitating faculty
                evaluations, tracking submission iterations, publishing official
                batch notices, and enforcing submission deadlines.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                3. Data Storage &amp; Security
              </h2>
              <p>
                Authentication, batch records, and submission metadata are
                stored securely using Firebase services, while uploaded project
                documents are hosted via Cloudinary. Access to student
                submissions is restricted to authenticated group members and
                authorized faculty administrators.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                4. Data Sharing &amp; Third Parties
              </h2>
              <p>
                We do not sell, rent, or trade your personal or academic data.
                Submitted repository links and live URLs are accessible only to
                the faculty members reviewing your batch.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                5. Contact &amp; Updates
              </h2>
              <p>
                For questions regarding your project data or account removal,
                please contact your department coordinator or faculty
                administrator.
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
            <Link href="/privacy" className="text-emerald-600 font-semibold">
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-emerald-600 transition-colors"
            >
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
