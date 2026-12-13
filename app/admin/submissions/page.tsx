"use client";

import { useState, useEffect, useRef } from "react";
import { db } from "@/lib/firebase";
import { collection, query, getDocs, orderBy } from "firebase/firestore";
import { Submission, Batch, Student } from "@/lib/types";
import {
  FaFilter,
  FaSearch,
  FaEye,
  FaGithub,
  FaLink,
  FaLayerGroup,
  FaSortAmountUp,
  FaClock,
  FaBan,
  FaChevronDown,
  FaCheck,
} from "react-icons/fa";
import SubmissionSidebar from "@/components/SubmissionSidebar";

function normalizeExternalUrl(url?: string): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getGroupNumber(groupId: string): number {
  const match = groupId.match(/\d+/);
  return match ? parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
}

const STATUS_SORT_ORDERS: Record<
  "status_pending" | "status_reviewing" | "status_accepted",
  Record<string, number>
> = {
  status_pending: { pending_review: 0, under_review: 1, review_done: 2 },
  status_reviewing: { under_review: 0, pending_review: 1, review_done: 2 },
  status_accepted: { review_done: 0, under_review: 1, pending_review: 2 },
};

type SortMode =
  | "group"
  | "recent"
  | "status_pending"
  | "status_reviewing"
  | "status_accepted";

export default function SubmissionsOverview() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [students, setStudents] = useState<Record<string, Student>>({});
  const [loading, setLoading] = useState(true);
  const [filterBatch, setFilterBatch] = useState("all");
  const [batchMenuOpen, setBatchMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("group");

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] =
    useState<Submission | null>(null);
  const batchMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        batchMenuRef.current &&
        !batchMenuRef.current.contains(e.target as Node)
      ) {
        setBatchMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBatchMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [subSnap, batchSnap, studentSnap] = await Promise.all([
          getDocs(
            query(collection(db, "submissions"), orderBy("updatedAt", "desc"))
          ),
          getDocs(query(collection(db, "batches"), orderBy("createdAt", "desc"))),
          getDocs(collection(db, "students")),
        ]);

        setSubmissions(
          subSnap.docs.map(
            (doc) => ({ id: doc.id, ...doc.data() } as Submission)
          )
        );

        const batchList = batchSnap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as Batch))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setBatches(batchList);

        // Default to the most recently created batch
        if (batchList.length > 0) {
          setFilterBatch(batchList[0].id);
        }

        const studentsMap: Record<string, Student> = {};
        studentSnap.docs.forEach((doc) => {
          studentsMap[doc.id] = { id: doc.id, ...doc.data() } as Student;
        });
        setStudents(studentsMap);
      } catch (err) {
        console.error("Error fetching admin submissions:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredSubmissions = submissions
    .filter((s) => {
      const matchesBatch = filterBatch === "all" || s.batchId === filterBatch;
      const matchesSearch = s.groupId
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchesBatch && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "recent") {
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      }
      if (
        sortBy === "status_pending" ||
        sortBy === "status_reviewing" ||
        sortBy === "status_accepted"
      ) {
        const orderMap = STATUS_SORT_ORDERS[sortBy];
        const orderA = orderMap[a.reviewStatus || "pending_review"] ?? 0;
        const orderB = orderMap[b.reviewStatus || "pending_review"] ?? 0;
        if (orderA !== orderB) return orderA - orderB;
      }
      const numDiff = getGroupNumber(a.groupId) - getGroupNumber(b.groupId);
      if (numDiff !== 0) return numDiff;
      return a.groupId.localeCompare(b.groupId);
    });

  const handleReviewClick = (sub: Submission) => {
    setSelectedSubmission(sub);
    setSidebarOpen(true);
  };

  const selectedBatchLabel =
    filterBatch === "all"
      ? "All Batches"
      : batches.find((b) => b.id === filterBatch)?.name || "Select Batch";

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold mb-2">Project Submissions</h1>
        <p className="text-secondary">
          View and review all student project entries.
        </p>
      </div>

      {/* Filters */}
      <div className="glass-card p-5 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
        <div className="flex-1 min-w-[200px] relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted">
            <FaSearch size={14} />
          </span>
          <input
            type="text"
            placeholder="Search by Reg ID or Group..."
            className="input !pl-11 !py-2.5 !bg-slate-50/70 !border-slate-200 focus:!bg-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Custom Batch Filter Dropdown */}
        <div ref={batchMenuRef} className="relative min-w-[240px]">
          <button
            type="button"
            onClick={() => setBatchMenuOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
              batchMenuOpen
                ? "bg-white border-emerald-500 ring-3 ring-emerald-500/15 text-slate-900"
                : "bg-slate-50/70 border-slate-200 text-slate-800 hover:border-slate-300"
            }`}
            aria-expanded={batchMenuOpen}
          >
            <span className="flex items-center gap-2.5 truncate">
              <FaFilter className="text-emerald-600 shrink-0" size={12} />
              <span className="truncate">{selectedBatchLabel}</span>
            </span>
            <FaChevronDown
              size={11}
              className={`text-slate-400 shrink-0 transition-transform ${
                batchMenuOpen ? "rotate-180 text-emerald-600" : ""
              }`}
            />
          </button>

          {batchMenuOpen && (
            <div className="absolute right-0 left-0 sm:left-auto sm:w-72 mt-2 z-30 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/10 p-2 animate-fade-in">
              <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Filter by Batch
              </div>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    setFilterBatch("all");
                    setBatchMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    filterBatch === "all"
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>All Batches</span>
                  {filterBatch === "all" && (
                    <FaCheck size={11} className="text-emerald-600" />
                  )}
                </button>

                {batches.map((b, idx) => {
                  const active = filterBatch === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setFilterBatch(b.id);
                        setBatchMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-emerald-50 text-emerald-700"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="truncate">{b.name}</span>
                        {idx === 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0">
                            Latest
                          </span>
                        )}
                      </span>
                      {active && (
                        <FaCheck
                          size={11}
                          className="text-emerald-600 shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Submissions Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>
                <button
                  type="button"
                  onClick={() =>
                    setSortBy((prev) => (prev === "group" ? "recent" : "group"))
                  }
                  className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-xs text-slate-600 hover:text-emerald-600 transition-colors cursor-pointer"
                  title={
                    sortBy === "group"
                      ? "Sorted by Group (1, 2, 3...). Click to sort by recent updates."
                      : "Sorted by Recent Updates. Click to sort by Group (1, 2, 3...)."
                  }
                >
                  <span>Group</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] normal-case tracking-normal">
                    {sortBy === "group" ? (
                      <>
                        <FaSortAmountUp size={9} /> 1→N
                      </>
                    ) : (
                      <>
                        <FaClock size={9} /> Recent
                      </>
                    )}
                  </span>
                </button>
              </th>
              <th>Semester</th>
              <th>Resubmission</th>
              <th>
                <button
                  type="button"
                  onClick={() =>
                    setSortBy((prev) =>
                      prev === "status_pending"
                        ? "status_reviewing"
                        : prev === "status_reviewing"
                        ? "status_accepted"
                        : prev === "status_accepted"
                        ? "group"
                        : "status_pending"
                    )
                  }
                  className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-xs text-slate-600 hover:text-emerald-600 transition-colors cursor-pointer"
                  title="Click to cycle status sort: Pending → Reviewing → Accepted → Normal"
                >
                  <span>Status</span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] normal-case tracking-normal ${
                      sortBy === "status_pending"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : sortBy === "status_reviewing"
                        ? "bg-blue-50 text-blue-600 border-blue-200"
                        : sortBy === "status_accepted"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    {sortBy === "status_pending"
                      ? "Pending ↑"
                      : sortBy === "status_reviewing"
                      ? "Reviewing ↑"
                      : sortBy === "status_accepted"
                      ? "Accepted ↑"
                      : "Normal"}
                  </span>
                </button>
              </th>
              <th>Links</th>
              <th>Last Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(5)
                .fill(0)
                .map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7}>
                      <div className="h-10 skeleton" />
                    </td>
                  </tr>
                ))
            ) : filteredSubmissions.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-12 text-text-muted italic"
                >
                  No submissions found matching filters.
                </td>
              </tr>
            ) : (
              filteredSubmissions.map((sub) => {
                const githubHref = normalizeExternalUrl(sub.githubUrl);
                const websiteHref = normalizeExternalUrl(sub.websiteUrl);
                return (
                  <tr key={sub.id}>
                    <td>
                      <span className="badge badge-info">{sub.groupId}</span>
                    </td>
                    <td>
                      <span className="flex items-center gap-2">
                        <FaLayerGroup size={12} className="text-accent" />
                        {batches.find((b) => b.id === sub.batchId)?.name ||
                          "Unknown"}
                      </span>
                    </td>
                    <td>
                      {sub.resubmissionCount && sub.resubmissionCount > 0 ? (
                        <span className="badge badge-amber text-[10px] px-1.5 py-0.5">
                          Resubmission {sub.resubmissionCount}
                        </span>
                      ) : (
                        <span className="text-text-muted text-[10px]">—</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          sub.reviewStatus === "review_done"
                            ? "badge-success"
                            : sub.reviewStatus === "under_review"
                            ? "bg-blue-50 text-blue-600 border border-blue-200"
                            : "badge-warning"
                        }`}
                      >
                        {sub.reviewStatus === "review_done"
                          ? "Accepted"
                          : sub.reviewStatus === "under_review"
                          ? "Reviewing"
                          : "Pending"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        {githubHref ? (
                          <a
                            href={githubHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-700 hover:text-emerald-600 transition-colors"
                            title="Open GitHub Repository"
                          >
                            <FaGithub size={16} />
                          </a>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-slate-400 text-xs"
                            title="GitHub link is not available."
                          >
                            <FaBan size={13} />
                          </span>
                        )}
                        {websiteHref && (
                          <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-600 hover:text-emerald-500 transition-colors"
                            title="Open Live Website"
                          >
                            <FaLink size={14} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="text-xs">
                      {new Date(sub.updatedAt).toLocaleString()}
                    </td>
                    <td>
                      <button
                        onClick={() => handleReviewClick(sub)}
                        className="btn btn-secondary btn-sm gap-2"
                      >
                        <FaEye size={14} /> Review
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <SubmissionSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        submission={selectedSubmission!}
        student={
          selectedSubmission
            ? students[selectedSubmission.studentId]
            : undefined
        }
        batch={
          selectedSubmission
            ? batches.find((b) => b.id === selectedSubmission.batchId)
            : undefined
        }
      />
    </div>
  );
}
