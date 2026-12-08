"use client";

import * as React from "react";
import Link from "next/link";
import { BarChart3, Clock, PieChart, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AuditCategory,
  AuditDimension,
  AuditMacroSummary,
  EvidenceGrade,
} from "@/types/audit";

const CATEGORY_LABELS: Record<AuditCategory, string> = {
  MEGA_TRANSPORT: "মেগা পরিবহন",
  ENERGY_POWER: "জ্বালানি ও বিদ্যুৎ",
  PORT_LOGISTICS: "বন্দর ও লজিস্টিকস",
  SOCIAL_SAFETY: "সামাজিক সুরক্ষা",
  EDUCATION_HEALTH: "শিক্ষা ও স্বাস্থ্য",
  GOVERNANCE_LEGAL: "সুশাসন ও আইন",
  SOVEREIGN_MACRO: "সামষ্টিক অর্থনীতি",
};

const GRADE_META: Record<
  EvidenceGrade,
  { label: string; color: string; stroke: string; badge: string }
> = {
  A: {
    label: "গ্রেড A (উচ্চ প্রমাণ)",
    color: "bg-emerald-500",
    stroke: "#10b981",
    badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  B: {
    label: "গ্রেড B (মাঝারি প্রমাণ)",
    color: "bg-sky-500",
    stroke: "#0ea5e9",
    badge: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  },
  C: {
    label: "গ্রেড C (দুর্বল/ব্যয়স্ফীতি)",
    color: "bg-amber-500",
    stroke: "#f59e0b",
    badge: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  D: {
    label: "গ্রেড D (ঝুঁকিপূর্ণ)",
    color: "bg-rose-500",
    stroke: "#f43f5e",
    badge: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  },
};

export function MacroAnalyticsCharts({
  summary,
}: {
  summary: AuditMacroSummary | null;
}) {
  const [rankingMode, setRankingMode] = React.useState<"overrun" | "delay">("overrun");

  if (!summary) return null;

  const gradeDist = summary.gradeDistribution || [];
  const totalGraded = gradeDist.reduce((s, g) => s + g.count, 0) || 1;
  const categoryBreakdown = summary.categoryBreakdown || [];
  const maxCatBudget = Math.max(
    1,
    ...categoryBreakdown.map((c) => Math.max(c.originalCostBdt, c.revisedCostBdt)),
  );

  const rankedRows =
    rankingMode === "overrun"
      ? summary.topOverruns || []
      : summary.topDelays || [];
  const maxRankMetric = Math.max(
    1,
    ...rankedRows.map((r) =>
      rankingMode === "overrun" ? Math.max(0, r.costIncreasePct) : r.delayYears,
    ),
  );

  // SVG Donut ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            ভিজ্যুয়াল অডিট বিশ্লেষণ (বাজেট, বিলম্ব ও গ্রেড বিন্যাস)
          </h2>
          <p className="text-xs text-slate-400">
            ডাটাবেসে সংরক্ষিত {summary.totalReportBlocks}টি অডিট ব্লকের লাইভ পরিসংখ্যান
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Grade Distribution Donut + Breakdown */}
        <Card className="bg-slate-900/70 border-slate-800">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-sky-400" />
              এভিডেন্স গ্রেড ডিস্ট্রিবিউশন
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
            <svg
              viewBox="0 0 120 120"
              className="w-28 h-28 shrink-0"
              role="img"
              aria-label="Evidence grade distribution chart"
            >
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#1e293b"
                strokeWidth="14"
              />
              {gradeDist.map((item) => {
                const fraction = item.count / totalGraded;
                const dashArray = `${fraction * circumference} ${circumference}`;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;
                if (item.count === 0) return null;
                return (
                  <circle
                    key={item.grade}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={GRADE_META[item.grade].stroke}
                    strokeWidth="14"
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 60 60)"
                  />
                );
              })}
              <text
                x="60"
                y="57"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="18"
                fontWeight="800"
              >
                {summary.totalReportBlocks}
              </text>
              <text
                x="60"
                y="72"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9"
              >
                ডসিয়ার
              </text>
            </svg>

            <div className="w-full space-y-2">
              {gradeDist.map((item) => {
                const pct = Math.round((item.count / totalGraded) * 100);
                return (
                  <div key={item.grade} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        {GRADE_META[item.grade].label}
                      </span>
                      <span className="font-mono font-bold text-slate-200">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${GRADE_META[item.grade].color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 2. Category Breakdown: Original vs Revised Cost */}
        <Card className="bg-slate-900/70 border-slate-800 lg:col-span-2">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-100 flex flex-wrap items-center justify-between gap-2">
              <span>খাতভিত্তিক মূল বনাম সংশোধিত বাজেট (কোটি টাকা)</span>
              <span className="flex items-center gap-3 text-[11px] font-normal text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-500" /> মূল ব্যয়
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> সংশোধিত ব্যয়
                </span>
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-3">
            {categoryBreakdown.map((cat) => {
              const origW = Math.max(2, (cat.originalCostBdt / maxCatBudget) * 100);
              const revW = Math.max(2, (cat.revisedCostBdt / maxCatBudget) * 100);
              return (
                <div key={cat.category} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-medium text-slate-200">
                      {CATEGORY_LABELS[cat.category] || cat.category}{" "}
                      <span className="text-slate-500 font-mono">({cat.count})</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      ৳{Math.round(cat.originalCostBdt).toLocaleString()} →{" "}
                      <span className="text-amber-400 font-semibold">
                        ৳{Math.round(cat.revisedCostBdt).toLocaleString()} কো.
                      </span>{" "}
                      <span className="text-rose-400">
                        ({cat.avgCostIncreasePct >= 0 ? "+" : ""}
                        {cat.avgCostIncreasePct}%)
                      </span>
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-full rounded bg-slate-950 overflow-hidden">
                      <div
                        className="h-full bg-slate-500 rounded"
                        style={{ width: `${origW}%` }}
                      />
                    </div>
                    <div className="h-2 w-full rounded bg-slate-950 overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded"
                        style={{ width: `${revW}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* 3. Top Cost Overrun vs Longest Delay Interactive Comparison */}
      {rankedRows.length > 0 && (
        <Card className="bg-slate-900/70 border-slate-800">
          <CardHeader className="p-4 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm font-bold text-slate-100 flex items-center gap-2">
              {rankingMode === "overrun" ? (
                <TrendingUp className="w-4 h-4 text-rose-400" />
              ) : (
                <Clock className="w-4 h-4 text-sky-400" />
              )}
              {rankingMode === "overrun"
                ? "সর্বোচ্চ ব্যয় বৃদ্ধি পাওয়া প্রকল্প (Top Cost Escalations)"
                : "সর্বোচ্চ সময় বিলম্বিত প্রকল্প (Longest Schedule Delays)"}
            </CardTitle>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setRankingMode("overrun")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  rankingMode === "overrun"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                ব্যয় বৃদ্ধি (%)
              </button>
              <button
                type="button"
                onClick={() => setRankingMode("delay")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  rankingMode === "delay"
                    ? "bg-sky-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                সময় বিলম্ব (বছর)
              </button>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
            {rankedRows.map((row) => {
              const metric =
                rankingMode === "overrun"
                  ? Math.max(0, row.costIncreasePct)
                  : row.delayYears;
              const widthPct = Math.max(4, Math.min(100, (metric / maxRankMetric) * 100));
              return (
                <Link
                  key={row.slug}
                  href={`/reports/${row.slug}`}
                  className="p-3 rounded-lg border border-slate-800/80 bg-slate-950/60 hover:border-emerald-500/40 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-200 truncate">
                      <span className="font-mono text-emerald-400 mr-1.5">
                        #{row.projectNumber}
                      </span>
                      {row.titleBn}
                    </span>
                    <Badge className={`text-[10px] shrink-0 ${GRADE_META[row.overallGrade].badge}`}>
                      {row.overallGrade}
                    </Badge>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        rankingMode === "overrun" ? "bg-rose-500" : "bg-sky-500"
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>
                      ৳{row.originalCostBdt.toLocaleString()} → ৳
                      {row.revisedCostBdt.toLocaleString()} কো.
                    </span>
                    <span
                      className={
                        rankingMode === "overrun"
                          ? "text-rose-400 font-bold"
                          : "text-sky-400 font-bold"
                      }
                    >
                      {rankingMode === "overrun"
                        ? `+${row.costIncreasePct}%`
                        : `${row.delayYears} বছর`}
                    </span>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

export function DossierAnalyticsCard({
  originalCostBdt,
  revisedCostBdt,
  costIncreasePct,
  delayYears,
  dimensions = [],
}: {
  originalCostBdt: number;
  revisedCostBdt: number;
  costIncreasePct: number;
  delayYears: number;
  dimensions: AuditDimension[];
}) {
  const maxCost = Math.max(1, originalCostBdt, revisedCostBdt);
  const origWidth = Math.max(4, (originalCostBdt / maxCost) * 100);
  const revWidth = Math.max(4, (revisedCostBdt / maxCost) * 100);

  const counts: Record<EvidenceGrade, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const dim of dimensions) {
    if (dim.grade in counts) counts[dim.grade] += 1;
  }
  const totalDims = dimensions.length || 1;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-900/70 border border-slate-800">
      {/* Budget & Timeline Comparison */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200">
          <span>প্রাক্কলিত বনাম সংশোধিত ব্যয় ও সময়সীমা</span>
          <span className="font-mono text-rose-400">
            {costIncreasePct >= 0 ? "+" : ""}
            {costIncreasePct}% • {delayYears} বছর বিলম্ব
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">মূল ডিপিপি ব্যয়</span>
              <span className="font-mono text-slate-200">
                ৳ {originalCostBdt.toLocaleString()} কোটি
              </span>
            </div>
            <div className="h-2.5 w-full rounded bg-slate-950 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded"
                style={{ width: `${origWidth}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">সংশোধিত / চূড়ান্ত ব্যয়</span>
              <span className="font-mono text-amber-400">
                ৳ {revisedCostBdt.toLocaleString()} কোটি
              </span>
            </div>
            <div className="h-2.5 w-full rounded bg-slate-950 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded"
                style={{ width: `${revWidth}%` }}
              />
            </div>
          </div>

          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">সময়সীমা বিচ্যুতি (Delay)</span>
              <span className="font-mono text-sky-400">{delayYears} বছর</span>
            </div>
            <div className="h-2 w-full rounded bg-slate-950 overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded"
                style={{ width: `${Math.min(100, Math.max(5, (delayYears / 20) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 16-Point Matrix Dimension Grade Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200">
          <span>১৬-পয়েন্ট সূচকের গ্রেড বিন্যাস</span>
          <span className="font-mono text-[11px] text-slate-400">
            মোট সূচক: {dimensions.length}
          </span>
        </div>

        <div className="h-3.5 w-full rounded-full bg-slate-950 overflow-hidden flex">
          {(["A", "B", "C", "D"] as EvidenceGrade[]).map((g) => {
            const pct = (counts[g] / totalDims) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={g}
                className={GRADE_META[g].color}
                style={{ width: `${pct}%` }}
                title={`Grade ${g}: ${counts[g]}`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {(["A", "B", "C", "D"] as EvidenceGrade[]).map((g) => (
            <div
              key={g}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80"
            >
              <span className="text-slate-300 text-[11px]">গ্রেড {g}</span>
              <Badge className={`text-[10px] ${GRADE_META[g].badge}`}>
                {counts[g]} ({Math.round((counts[g] / totalDims) * 100)}%)
              </Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

