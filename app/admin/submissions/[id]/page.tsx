"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Submission, Batch, Student, ReviewStatus } from "@/lib/types";
import { useParams, useRouter } from "next/navigation";
import { 
  FaArrowLeft, FaGithub, FaLink, FaFilePdf, FaYoutube, 
  FaImage, FaUserFriends, FaEnvelope, FaIdCard, FaCheckCircle, FaClock, FaSearch, FaFilePowerpoint, FaFileAlt, FaFileContract, FaTag, FaTimes, FaCopyright, FaFileImage, FaBook, FaBan, FaChevronLeft, FaChevronRight
} from "react-icons/fa";

const STATUS_CONFIG: Record<ReviewStatus, { label: string; icon: React.ReactNode; color: string; bg: string; border: string }> = {
  pending_review: { label: "Pending", icon: <FaClock size={12} />, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200" },
  under_review: { label: "Reviewing", icon: <FaSearch size={12} />, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
  review_done: { label: "Done", icon: <FaCheckCircle size={12} />, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
};

export default function SubmissionDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [loading, setLoading] = useState(true);

  // Status updating state
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [reviewComment, setReviewComment] = useState("");
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [expandedImageIndex, setExpandedImageIndex] = useState<number | null>(null);
  const [showAllScreenshots, setShowAllScreenshots] = useState(false);

  useEffect(() => {
    if (expandedImageIndex === null || !submission?.screenshotUrls?.length) return;
    const total = submission.screenshotUrls.length;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpandedImageIndex(null);
      else if (e.key === "ArrowLeft")
        setExpandedImageIndex((prev) => (prev === null ? null : (prev - 1 + total) % total));
      else if (e.key === "ArrowRight")
        setExpandedImageIndex((prev) => (prev === null ? null : (prev + 1) % total));
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedImageIndex, submission?.screenshotUrls?.length]);

  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      try {
        const subDoc = await getDoc(doc(db, "submissions", id as string));
        if (subDoc.exists()) {
          const subData = { id: subDoc.id, ...subDoc.data() } as Submission;
          setSubmission(subData);
          setReviewComment(subData.reviewComment || "");

          const [studDoc, batchDoc] = await Promise.all([
            getDoc(doc(db, "students", subData.studentId)),
            getDoc(doc(db, "batches", subData.batchId))
          ]);

          if (studDoc.exists()) setStudent({ id: studDoc.id, ...studDoc.data() } as Student);
          if (batchDoc.exists()) setBatch({ id: batchDoc.id, ...batchDoc.data() } as Batch);
        }
      } catch (err) {
        console.error("Error fetching submission details:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  const handleStatusChange = async (newStatus: ReviewStatus) => {
    if (!submission) return;
    setUpdatingStatus(true);
    try {
      if (newStatus === "review_done") {
        setShowCommentInput(true);
        setUpdatingStatus(false);
        return;
      }
      await updateDoc(doc(db, "submissions", submission.id), { reviewStatus: newStatus });
      setSubmission({ ...submission, reviewStatus: newStatus });
    } catch (err) { 
      console.error(err); 
    } finally { 
      setUpdatingStatus(false); 
    }
  };

  const handleSaveReviewComment = async (markDone = false) => {
    if (!submission) return;
    setUpdatingStatus(true);
    try {
      const nextStatus: ReviewStatus = markDone
        ? "review_done"
        : submission.reviewStatus || "pending_review";
      await updateDoc(doc(db, "submissions", submission.id), {
        reviewStatus: nextStatus,
        reviewComment,
      });
      setSubmission({
        ...submission,
        reviewStatus: nextStatus,
        reviewComment,
      });
      setShowCommentInput(false);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <div className="space-y-6"><div className="h-20 w-40 skeleton" /><div className="h-96 skeleton" /></div>;
  if (!submission) return <div className="text-center py-20">Submission not found.</div>;

  const currentStatus = submission.reviewStatus || "pending_review";
  const statusInfo = STATUS_CONFIG[currentStatus];

  const renderDocLink = (label: string, url: string | undefined, icon: React.ReactNode, color: string, key?: React.Key) => {
    if (!url) return null;
    return (
      <a key={key} href={url} target="_blank" rel="noreferrer" className={`flex items-center gap-3 p-3 rounded-xl bg-bg-primary border border-border hover:border-${color}-300 transition-all`}>
        <div className={`w-8 h-8 rounded-lg bg-${color}-50 flex items-center justify-center text-${color}-500 shrink-0`}>
          {icon}
        </div>
        <div className="min-w-0 flex-1 flex justify-between items-center">
          <p className="text-xs font-bold text-gray-800 truncate">{label}</p>
          <p className="text-[10px] font-bold uppercase text-accent hover:underline ml-2">Open Link</p>
        </div>
      </a>
    );
  };

  return (
    <div className="space-y-5 animate-fade-in pb-10">
      <button 
        onClick={() => router.back()}
        className="btn btn-secondary btn-sm gap-2 text-text-muted hover:text-primary"
      >
        <FaArrowLeft size={14} /> Back to Submissions
      </button>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
            <h1 className="text-2xl font-bold mb-1">{student?.name || "Student Submission"}</h1>
            <div className="flex items-center gap-2">
              <span className="badge badge-info text-sm">Group {submission.groupId}</span>
              {submission.resubmissionCount && submission.resubmissionCount > 0 ? (
                <span className="badge badge-amber text-sm animate-pulse">Resubmission {submission.resubmissionCount}</span>
              ) : null}
              <span className="text-text-muted">•</span>
              <span className="text-secondary">{batch?.name}</span>
            </div>
          </div>
        <div className="text-right flex flex-col md:items-end">
          <p className="text-xs text-text-muted uppercase font-bold tracking-widest mb-1">Submitted On</p>
          <p className="font-semibold">{new Date(submission.submittedAt).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left Column: Media & Links */}
        <div className="lg:col-span-2 space-y-5">
          
          {/* Main Links */}
          <div className="glass-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {submission.githubUrl?.trim() ? (
              <a
                href={
                  /^https?:\/\//i.test(submission.githubUrl.trim())
                    ? submission.githubUrl.trim()
                    : `https://${submission.githubUrl.trim()}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-xl bg-bg-primary border hover:border-accent transition-all"
              >
                <div className="w-12 h-12 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0"><FaGithub size={24} /></div>
                <div className="min-w-0"><p className="text-xs text-text-muted font-bold uppercase">Repository</p><p className="font-semibold text-sm truncate">{submission.githubUrl}</p></div>
              </a>
            ) : (
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400">
                <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0"><FaBan size={20} /></div>
                <div><p className="text-xs text-slate-400 font-bold uppercase">Repository</p><p className="font-semibold text-xs text-slate-500">GitHub link is not available.</p></div>
              </div>
            )}
            {submission.websiteUrl?.trim() && (
              <a
                href={
                  /^https?:\/\//i.test(submission.websiteUrl.trim())
                    ? submission.websiteUrl.trim()
                    : `https://${submission.websiteUrl.trim()}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-xl bg-bg-primary border hover:border-emerald-500 transition-all"
              >
                <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><FaLink size={24} /></div>
                <div><p className="text-xs text-text-muted font-bold uppercase">Live Demo</p><p className="font-semibold text-sm">Visit Website</p></div>
              </a>
            )}
            {submission.youtubeUrl?.trim() && (
              <a
                href={
                  /^https?:\/\//i.test(submission.youtubeUrl.trim())
                    ? submission.youtubeUrl.trim()
                    : `https://${submission.youtubeUrl.trim()}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-1 sm:col-span-2 flex items-center gap-4 p-4 rounded-xl bg-bg-primary border hover:border-rose-500 transition-all"
              >
                <div className="w-12 h-12 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-500"><FaYoutube size={24} /></div>
                <div className="min-w-0"><p className="text-xs text-text-muted font-bold uppercase">Video Link</p><p className="font-semibold text-sm truncate">{submission.youtubeUrl}</p></div>
              </a>
            )}
          </div>

          {/* Structured Documents List */}
          <div className="glass-card p-4">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <FaFileAlt className="text-accent" /> Submitted Documents & Reviews
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              {/* Left Side: Core Documents */}
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2">Core Documents</p>
                {renderDocLink("Research Paper", submission.researchPaperUrl, <FaFilePdf size={16} />, "rose")}
                {renderDocLink("Synopsis", submission.synopsisUrl, <FaFileAlt size={16} />, "blue")}
                {renderDocLink("Sponsorship Letter", submission.sponsorshipLetterUrl, <FaFileContract size={16} />, "purple")}
                {renderDocLink("Copyright", submission.copyrightUrl, <FaCopyright size={16} />, "amber")}
              </div>

              {/* Right Side: PPTs */}
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2">Review PPTs</p>
                {renderDocLink("Review 1 PPT", submission.review1PptUrl, <FaFilePowerpoint size={16} />, "orange")}
                {renderDocLink("Review 2 PPT", submission.review2PptUrl, <FaFilePowerpoint size={16} />, "orange")}
                {renderDocLink("Review 3 PPT", submission.review3PptUrl, <FaFilePowerpoint size={16} />, "orange")}
                {renderDocLink("Final Review PPT", submission.finalReviewPptUrl, <FaFilePowerpoint size={16} />, "rose")}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-border">
              <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2">Visuals & Final Book</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {renderDocLink("Project Poster", submission.posterUrl, <FaFileImage size={16} />, "emerald")}
                {renderDocLink("Black Book", submission.blackBookUrl, <FaBook size={16} />, "zinc")}
              </div>
            </div>

            {!submission.researchPaperUrl && !submission.review1PptUrl && !submission.review2PptUrl && !submission.review3PptUrl && !submission.finalReviewPptUrl && !submission.synopsisUrl && !submission.sponsorshipLetterUrl && !submission.copyrightUrl && !submission.posterUrl && !submission.blackBookUrl && (
              <p className="text-sm font-semibold text-gray-400 italic bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">No documents uploaded.</p>
            )}
          </div>

          {/* Screenshots Gallery */}
          {submission.screenshotUrls && submission.screenshotUrls.length > 0 && (
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold flex items-center gap-3">
                  <FaImage className="text-blue-500" /> Screenshots
                </h3>
                {submission.screenshotUrls.length > 2 && (
                  <button 
                    onClick={() => setShowAllScreenshots(!showAllScreenshots)}
                    className="text-xs font-bold text-accent hover:underline uppercase tracking-wider"
                  >
                    {showAllScreenshots ? "Show Less" : `View All ${submission.screenshotUrls.length}`}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(showAllScreenshots ? submission.screenshotUrls : submission.screenshotUrls.slice(0, 2)).map((url, i) => (
                  <div 
                    key={i} 
                    className="rounded-xl overflow-hidden border border-border shadow-md cursor-pointer"
                    onClick={() => setExpandedImageIndex(i)}
                  >
                    <img src={url} alt={`Screenshot ${i+1}`} className="w-full h-auto hover:scale-105 transition-transform" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Group Members Section */}
          {submission.members && submission.members.length > 0 && (
            <div className="glass-card p-4">
              <h3 className="text-lg font-bold mb-3 flex items-center gap-3">
                <FaUserFriends className="text-emerald-500" /> Group Members
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {submission.members.map((member, i) => (
                  <div key={i} className="p-3 rounded-xl bg-bg-primary border border-border flex items-center gap-3 hover:border-accent/30 transition-all">
                    <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0 border border-border">
                      {member.profilePictureUrl ? (
                         <img src={member.profilePictureUrl} alt={member.fullName} className="w-full h-full object-cover" />
                      ) : (
                         <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <FaIdCard size={18} />
                         </div>
                      )}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <p className="font-bold text-text-primary truncate">{member.fullName}</p>
                      <p className="text-xs text-text-muted flex items-center gap-2"><FaIdCard size={10} /> {member.registrationNumber}</p>
                      <p className="text-xs text-text-muted flex items-center gap-2 truncate"><FaEnvelope size={10} /> {member.collegeEmail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Review Status & Chat */}
        <div className="space-y-5">
          
          {/* Status Control Panel */}
          <div className="glass-card p-4">
            <h3 className="text-lg font-bold mb-3 flex items-center gap-2"><FaCheckCircle className="text-emerald-500" /> Review Status</h3>
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold ${statusInfo.bg} ${statusInfo.color} border mb-4`}>
              {statusInfo.icon} {statusInfo.label}
            </div>

            {submission.resubmissionCount && submission.resubmissionCount > 0 && currentStatus === "pending_review" && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                  <FaSearch size={14} />
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-800">Review Again</p>
                  <p className="text-[10px] text-amber-600">The student has re-uploaded files for review.</p>
                </div>
              </div>
            )}

            {submission.reviewComment && (
              <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                <p className="text-[10px] text-emerald-600 font-bold uppercase mb-2">Faculty Comment</p>
                <p className="text-sm text-gray-800 whitespace-pre-wrap">{submission.reviewComment}</p>
              </div>
            )}

            <div className="space-y-4">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Update Status</p>
              <div className="flex flex-col gap-2">
                {(Object.keys(STATUS_CONFIG) as ReviewStatus[]).map((status) => {
                  const config = STATUS_CONFIG[status];
                  return (
                    <button 
                      key={status} 
                      onClick={() => handleStatusChange(status)} 
                      disabled={updatingStatus || currentStatus === status} 
                      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border w-full transition-all ${
                        currentStatus === status ? `${config.bg} ${config.color} shadow-sm border-${config.color}` : "bg-bg-primary text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {config.icon} Mark as {config.label}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Faculty Comment</p>
                  {!showCommentInput && (
                    <button
                      type="button"
                      onClick={() => setShowCommentInput(true)}
                      className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                    >
                      {submission.reviewComment ? "Edit Comment" : "+ Add Comment"}
                    </button>
                  )}
                </div>

                {showCommentInput && (
                  <div className="p-4 bg-bg-primary rounded-xl border animate-fade-in">
                    <textarea 
                      className="input text-sm mb-3" 
                      rows={4} 
                      placeholder="Enter official review feedback..." 
                      value={reviewComment} 
                      onChange={(e) => setReviewComment(e.target.value)} 
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveReviewComment(currentStatus !== "review_done")}
                        disabled={updatingStatus}
                        className="btn btn-primary flex-1 btn-sm"
                      >
                        <FaCheckCircle /> Save Feedback
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCommentInput(false)}
                        className="btn btn-secondary btn-sm px-4"
                      >
                        <FaTimes size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>

      {expandedImageIndex !== null &&
        submission.screenshotUrls &&
        submission.screenshotUrls[expandedImageIndex] && (
          <div
            className="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-4 sm:p-10 animate-fade-in backdrop-blur-sm"
            onClick={() => setExpandedImageIndex(null)}
          >
            {/* Top-Right Close Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedImageIndex(null);
              }}
              className="fixed top-5 right-5 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close image preview"
            >
              <FaTimes size={18} />
            </button>

            {/* Left Navigation Button */}
            {submission.screenshotUrls.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const total = submission.screenshotUrls.length;
                  setExpandedImageIndex((prev) =>
                    prev === null ? 0 : (prev - 1 + total) % total
                  );
                }}
                className="fixed left-4 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous image"
              >
                <FaChevronLeft size={18} />
              </button>
            )}

            <img
              src={submission.screenshotUrls[expandedImageIndex]}
              alt={`Expanded Screenshot ${expandedImageIndex + 1}`}
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Right Navigation Button */}
            {submission.screenshotUrls.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const total = submission.screenshotUrls.length;
                  setExpandedImageIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % total
                  );
                }}
                className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next image"
              >
                <FaChevronRight size={18} />
              </button>
            )}

            {/* Image Counter */}
            {submission.screenshotUrls.length > 1 && (
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-black/60 text-white text-xs font-semibold border border-white/15">
                {expandedImageIndex + 1} / {submission.screenshotUrls.length}
              </div>
            )}
          </div>
        )}
    </div>
  );
}
