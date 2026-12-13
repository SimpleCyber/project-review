"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  deleteDoc,
  orderBy,
} from "firebase/firestore";
import { Batch, Student } from "@/lib/types";
import {
  FaPlus,
  FaLock,
  FaUnlock,
  FaTrash,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationCircle,
  FaEdit,
  FaTimes,
  FaSave,
  FaFilter,
} from "react-icons/fa";
import ConfirmationModal from "@/components/ConfirmationModal";

const AVAILABLE_YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [registeredCounts, setRegisteredCounts] = useState<
    Record<string, number>
  >({});
  const [filterBatch, setFilterBatch] = useState("all");
  const [loading, setLoading] = useState(true);

  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [semesterNum, setSemesterNum] = useState<number>(1);
  const [groupCount, setGroupCount] = useState<number | "">(6);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editYear, setEditYear] = useState<number>(new Date().getFullYear());
  const [editSemesterNum, setEditSemesterNum] = useState<number>(1);
  const [editGroupCount, setEditGroupCount] = useState<number | "">(6);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");

  // Batch Deletion State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [batchToDelete, setBatchToDelete] = useState<Batch | null>(null);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [batchSnap, studentSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, "batches"),
            orderBy("year", "desc"),
            orderBy("batchNumber", "asc")
          )
        ),
        getDocs(collection(db, "students")),
      ]);

      const batchData = batchSnap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as Batch)
      );
      setBatches(batchData);

      const counts: Record<string, number> = {};
      studentSnap.docs.forEach((d) => {
        const s = d.data() as Student;
        if (s.batchId) {
          counts[s.batchId] = (counts[s.batchId] || 0) + 1;
        }
      });
      setRegisteredCounts(counts);
    } catch (err) {
      console.error("Error fetching batches/students:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);

    try {
      const batchName = `${year}-${year + 1} Semester ${semesterNum}`;
      if (batches.some((b) => b.name === batchName)) {
        throw new Error("A semester with this name already exists.");
      }

      await addDoc(collection(db, "batches"), {
        name: batchName,
        year,
        batchNumber: semesterNum,
        maxGroups: groupCount,
        isLocked: false,
        createdAt: Date.now(),
      });

      fetchAllData();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create semester."
      );
    } finally {
      setCreating(false);
    }
  };

  const startEditing = (batch: Batch) => {
    setEditingId(batch.id);
    setEditYear(batch.year);
    setEditSemesterNum(batch.batchNumber);
    setEditGroupCount(batch.maxGroups || 6);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleUpdateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError("");
    setUpdating(true);

    try {
      const batchName = `${editYear}-${editYear + 1} Semester ${editSemesterNum}`;
      await updateDoc(doc(db, "batches", editingId), {
        name: batchName,
        year: editYear,
        batchNumber: editSemesterNum,
        maxGroups: editGroupCount,
      });

      setEditingId(null);
      fetchAllData();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to update semester."
      );
    } finally {
      setUpdating(false);
    }
  };

  const toggleLock = async (batchId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, "batches", batchId), {
        isLocked: !currentStatus,
      });
      setBatches(
        batches.map((b) =>
          b.id === batchId ? { ...b, isLocked: !currentStatus } : b
        )
      );
    } catch (err) {
      console.error("Error toggling lock:", err);
    }
  };

  const deleteBatch = (batch: Batch) => {
    setBatchToDelete(batch);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteBatch = async () => {
    if (!batchToDelete) return;
    try {
      await deleteDoc(doc(db, "batches", batchToDelete.id));
      setBatches(batches.filter((b) => b.id !== batchToDelete.id));
      if (filterBatch === batchToDelete.id) {
        setFilterBatch("all");
      }
      setIsDeleteModalOpen(false);
      setBatchToDelete(null);
    } catch (err) {
      console.error("Error deleting batch:", err);
      setError("Failed to delete semester.");
    }
  };

  const displayedBatches =
    filterBatch === "all"
      ? batches
      : batches.filter((b) => b.id === filterBatch);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Manage Semesters</h1>
          <p className="text-secondary">
            Create and control project submission windows for different
            semesters.
          </p>
        </div>

        {/* Batch Filter Dropdown */}
        <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs self-start sm:self-auto">
          <FaFilter className="text-slate-400" size={13} />
          <select
            className="text-sm font-semibold text-slate-700 bg-transparent outline-none cursor-pointer pr-2"
            value={filterBatch}
            onChange={(e) => setFilterBatch(e.target.value)}
            aria-label="Filter batches"
          >
            <option value="all">All Batches ({batches.length})</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Create Batch Form */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FaPlus className="text-accent" /> New Semester
        </h2>
        <form
          onSubmit={handleCreateBatch}
          className="flex flex-wrap gap-4 items-end"
        >
          <div className="flex-1 min-w-[150px]">
            <label className="label">Year</label>
            <select
              className="select"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
            >
              {AVAILABLE_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}-{y + 1}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="label">Semester</label>
            <select
              className="select"
              value={semesterNum}
              onChange={(e) => setSemesterNum(parseInt(e.target.value))}
            >
              <option value={1}>Semester 1</option>
              <option value={2}>Semester 2</option>
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="label">Total Groups (e.g. 10)</label>
            <input
              type="number"
              className="input"
              value={groupCount}
              onChange={(e) =>
                setGroupCount(
                  e.target.value === "" ? "" : parseInt(e.target.value)
                )
              }
              min={1}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary h-[46px]"
            disabled={creating}
          >
            {creating ? <div className="spinner" /> : "Create Semester"}
          </button>
        </form>
        <p className="text-[10px] text-text-muted mt-4 uppercase font-bold tracking-widest">
          Currently configured for{" "}
          <span className="text-accent">{groupCount}</span> groups (B1 - B
          {groupCount})
        </p>
      </div>

      {/* Batches List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(3)
            .fill(0)
            .map((_, i) => <div key={i} className="stat-card h-40 skeleton" />)
        ) : displayedBatches.length === 0 ? (
          <div className="md:col-span-3 glass-card p-12 text-center text-text-muted italic">
            No semesters found. Create one above or switch the batch filter.
          </div>
        ) : (
          displayedBatches.map((batch) => {
            const registeredCount = registeredCounts[batch.id] || 0;
            return (
              <div
                key={batch.id}
                className="stat-card flex flex-col justify-between min-h-[300px] group transition-all hover:border-accent/40"
              >
                {editingId === batch.id ? (
                  <form
                    onSubmit={handleUpdateBatch}
                    className="space-y-4 h-full flex flex-col"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-bold text-accent">
                        Editing Semester
                      </h3>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="text-text-muted hover:text-rose-500"
                      >
                        <FaTimes size={18} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-text-muted">
                          Year
                        </label>
                        <select
                          className="input input-sm h-10"
                          value={editYear}
                          onChange={(e) =>
                            setEditYear(parseInt(e.target.value))
                          }
                        >
                          {AVAILABLE_YEARS.map((y) => (
                            <option key={y} value={y}>
                              {y}-{y + 1}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-text-muted">
                          Semester
                        </label>
                        <select
                          className="input input-sm h-10"
                          value={editSemesterNum}
                          onChange={(e) =>
                            setEditSemesterNum(parseInt(e.target.value))
                          }
                        >
                          <option value={1}>Semester 1</option>
                          <option value={2}>Semester 2</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-text-muted">
                        Total Groups
                      </label>
                      <input
                        type="number"
                        className="input input-sm h-10"
                        value={editGroupCount}
                        onChange={(e) =>
                          setEditGroupCount(
                            e.target.value === ""
                              ? ""
                              : parseInt(e.target.value)
                          )
                        }
                        required
                        min={1}
                      />
                    </div>
                    <div className="mt-auto pt-4">
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm w-full gap-2 h-10"
                        disabled={updating}
                      >
                        {updating ? (
                          <div className="spinner" />
                        ) : (
                          <>
                            <FaSave size={14} /> Update Semester
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div>
                      <div className="flex justify-between items-start mb-5">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm">
                          <FaCalendarAlt size={20} />
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className={`px-3 py-1.5 rounded-full text-[11px] uppercase tracking-wider font-extrabold flex items-center gap-1.5 shadow-sm border ${
                              batch.isLocked
                                ? "bg-rose-50 text-rose-600 border-rose-100"
                                : "bg-emerald-50 text-emerald-600 border-emerald-100"
                            }`}
                          >
                            {batch.isLocked ? (
                              <>
                                <FaLock size={10} /> Locked
                              </>
                            ) : (
                              <>
                                <FaCheckCircle size={10} /> Active
                              </>
                            )}
                          </div>
                          <button
                            onClick={() => startEditing(batch)}
                            className="w-8 h-8 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center text-gray-500 hover:text-emerald-600 hover:border-emerald-200 transition-all cursor-pointer"
                            title="Edit Semester"
                          >
                            <FaEdit size={12} />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-xl font-extrabold text-gray-900 mb-1 tracking-tight">
                        {batch.name}
                      </h3>
                      <p className="text-sm font-medium text-gray-500">
                        Created{" "}
                        {new Date(batch.createdAt).toLocaleDateString()}
                      </p>

                      <div className="mt-5 p-3 rounded-xl bg-gray-50/80 border border-gray-100 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-0.5">
                            Configuration
                          </p>
                          <p className="text-sm font-bold text-gray-800">
                            {registeredCount} / {batch.maxGroups || 6}{" "}
                            Registered
                          </p>
                        </div>
                        <div className="px-3 py-1 rounded-lg bg-white shadow-sm font-bold text-gray-400 border border-gray-100 text-[10px]">
                          B1 - B{batch.maxGroups || 6}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex gap-2 pt-4 border-t border-gray-100">
                      <button
                        onClick={() => toggleLock(batch.id, batch.isLocked)}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                          batch.isLocked
                            ? "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 shadow-sm hover:text-emerald-600 hover:border-emerald-200"
                            : "bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-500 hover:text-white shadow-sm"
                        }`}
                      >
                        {batch.isLocked ? (
                          <>
                            <FaUnlock size={14} /> Unlock
                          </>
                        ) : (
                          <>
                            <FaLock size={14} /> Lock
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => deleteBatch(batch)}
                        className="w-10 rounded-xl bg-white border border-gray-200 shadow-sm flex items-center justify-center text-rose-500 hover:bg-rose-50 hover:border-rose-200 transition-all"
                        title="Delete Semester"
                      >
                        <FaTrash size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="locked-banner bg-accent-light/30 border-accent/20">
        <FaExclamationCircle className="text-accent" />
        <p className="text-sm text-text-secondary">
          <strong>Pro Tip:</strong> Locking a semester prevents students from
          editing or submitting new projects. Useful for hard deadlines.
        </p>
      </div>

      {/* Delete Batch Modal */}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        title="Delete Semester?"
        message={`Are you sure you want to delete "${batchToDelete?.name}"? Students in this semester will no longer be able to submit or edit their projects.`}
        onConfirm={confirmDeleteBatch}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setBatchToDelete(null);
        }}
      />
    </div>
  );
}
