"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AuditDimension, EvidenceGrade } from "@/types/audit";

const GRADE_STYLE: Record<EvidenceGrade, string> = {
  A: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  B: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  C: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  D: "bg-rose-500/20 text-rose-300 border-rose-500/30",
};

export function SixteenPointMatrix({
  dimensions = [],
}: {
  dimensions: AuditDimension[];
}) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(
    dimensions[0]?.index ?? null,
  );

  if (dimensions.length === 0) {
    return (
      <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">
        এই প্রকল্পের ১৬-পয়েন্ট অডিট ম্যাট্রিক্স তথ্য এখনো যুক্ত করা হয়নি।
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Mobile (<md): Accordion view */}
      <div className="md:hidden space-y-2">
        {dimensions.map((dim) => {
          const isOpen = openIndex === dim.index;
          return (
            <div
              key={dim.id || dim.index}
              className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : dim.index)}
                className="w-full flex items-center justify-between gap-3 p-3.5 text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-emerald-400 shrink-0">
                    #{String(dim.index).padStart(2, "0")}
                  </span>
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {dim.topic}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className={`text-[10px] ${GRADE_STYLE[dim.grade]}`}>
                    {dim.grade}
                  </Badge>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </button>
              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-1 text-xs leading-relaxed text-slate-300 border-t border-slate-800/80">
                  {dim.findings}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop (>=md): Dense audit table */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4 w-14">#</th>
              <th className="py-3 px-4 w-64">মূল্যায়ন সূচক (Dimension)</th>
              <th className="py-3 px-4">অডিট পর্যবেক্ষণ (Findings)</th>
              <th className="py-3 px-4 w-20 text-center">গ্রেড</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-xs">
            {dimensions.map((dim) => (
              <tr
                key={dim.id || dim.index}
                className="hover:bg-slate-900/90 transition-colors"
              >
                <td className="py-3 px-4 font-mono font-bold text-emerald-400 align-top">
                  {String(dim.index).padStart(2, "0")}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-100 align-top">
                  {dim.topic}
                </td>
                <td className="py-3 px-4 text-slate-300 leading-relaxed align-top">
                  {dim.findings}
                </td>
                <td className="py-3 px-4 text-center align-top">
                  <Badge className={`text-[11px] ${GRADE_STYLE[dim.grade]}`}>
                    {dim.grade}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

