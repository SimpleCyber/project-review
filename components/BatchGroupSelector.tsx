"use client";

import { useState, useRef, useEffect } from "react";
import { Batch } from "@/lib/types";
import {
  FaCalendarAlt,
  FaLayerGroup,
  FaUsers,
  FaChevronDown,
  FaCheck,
} from "react-icons/fa";

interface BatchGroupSelectorProps {
  batches: Batch[];
  fetchingBatches: boolean;
  year: number;
  onYearChange: (year: number) => void;
  semester: number;
  onSemesterChange: (semester: number) => void;
  groupId: string;
  onGroupChange: (groupId: string) => void;
  availableGroups: string[];
  emptyGroupsText?: string;
}

export default function BatchGroupSelector({
  batches,
  fetchingBatches,
  year,
  onYearChange,
  semester,
  onSemesterChange,
  groupId,
  onGroupChange,
  availableGroups,
  emptyGroupsText = "No groups available",
}: BatchGroupSelectorProps) {
  const [openMenu, setOpenMenu] = useState<"year" | "group" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const uniqueYears = [...new Set(batches.map((b) => b.year))].sort(
    (a, b) => b - a
  );
  const availableSemesters = batches
    .filter((b) => b.year === year)
    .map((b) => b.batchNumber)
    .sort((a, b) => a - b);

  if (fetchingBatches) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3.5">
          <div className="h-14 skeleton rounded-xl" />
          <div className="h-14 skeleton rounded-xl" />
        </div>
        <div className="h-14 skeleton rounded-xl" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-4">
      {/* Row 1: Academic Year (Custom Pop-up Dropdown) + Semester (Side-by-Side Pills) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Academic Year Dropdown */}
        <div className="relative">
          <span className="label text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <FaCalendarAlt className="text-emerald-600" size={12} /> Academic
            Year
          </span>
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "year" ? null : "year"))
            }
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
              openMenu === "year"
                ? "bg-white border-emerald-500 ring-3 ring-emerald-500/15 text-slate-900"
                : "bg-slate-50/70 border-slate-200 text-slate-800 hover:border-slate-300"
            }`}
            aria-expanded={openMenu === "year"}
          >
            <span>
              {uniqueYears.length > 0 ? `${year}–${year + 1}` : "No batches"}
            </span>
            <FaChevronDown
              size={11}
              className={`text-slate-400 transition-transform ${
                openMenu === "year" ? "rotate-180 text-emerald-600" : ""
              }`}
            />
          </button>

          {/* Academic Year Pop-up */}
          {openMenu === "year" && (
            <div className="absolute left-0 right-0 mt-2 z-30 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/10 p-2 animate-fade-in">
              {uniqueYears.length > 0 ? (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {uniqueYears.map((y) => {
                    const active = year === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        onClick={() => {
                          onYearChange(y);
                          setOpenMenu(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "bg-emerald-50 text-emerald-700"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span>
                          {y}–{y + 1}
                        </span>
                        {active && (
                          <FaCheck size={11} className="text-emerald-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400 p-2 text-center">
                  No batches available
                </p>
              )}
            </div>
          )}
        </div>

        {/* Semester Side-by-Side Pills */}
        <div>
          <span className="label text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <FaLayerGroup className="text-emerald-600" size={12} /> Semester
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(availableSemesters.length > 0 ? availableSemesters : [1]).map(
              (s) => {
                const active = semester === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSemesterChange(s)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/20"
                        : "bg-slate-50/70 text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50"
                    }`}
                  >
                    Sem {s}
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Group Number (Custom Dropdown with Grid Pop-up) */}
      <div className="relative">
        <span className="label text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
          <FaUsers className="text-emerald-600" size={13} /> Group Number
        </span>
        <button
          type="button"
          disabled={availableGroups.length === 0}
          onClick={() =>
            setOpenMenu((prev) => (prev === "group" ? null : "group"))
          }
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
            availableGroups.length === 0
              ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
              : openMenu === "group"
              ? "bg-white border-emerald-500 ring-3 ring-emerald-500/15 text-slate-900 cursor-pointer"
              : "bg-slate-50/70 border-slate-200 text-slate-800 hover:border-slate-300 cursor-pointer"
          }`}
          aria-expanded={openMenu === "group"}
        >
          {availableGroups.length > 0 && groupId ? (
            <span className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-md bg-[#051329] text-white text-xs font-bold">
                {groupId}
              </span>
              <span className="text-xs font-normal text-slate-500">
                Click to choose group
              </span>
            </span>
          ) : (
            <span className="text-xs font-normal text-slate-500">
              {emptyGroupsText}
            </span>
          )}
          <FaChevronDown
            size={11}
            className={`text-slate-400 transition-transform ${
              openMenu === "group" ? "rotate-180 text-emerald-600" : ""
            }`}
          />
        </button>

        {/* Group Number Grid Pop-up */}
        {openMenu === "group" && (
          <div className="absolute left-0 right-0 mt-2 z-30 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/10 p-3 animate-fade-in">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Select Group
              </span>
              <span className="text-[11px] font-semibold text-emerald-600">
                {availableGroups.length} groups
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto p-0.5">
              {availableGroups.map((g) => {
                const active = groupId === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      onGroupChange(g);
                      setOpenMenu(null);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? "bg-[#051329] text-white border-[#051329] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
