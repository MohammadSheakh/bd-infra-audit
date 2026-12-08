"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  Eye,
  Youtube,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HybridPaginationDock } from "@/components/ui/HybridPaginationDock";
import { apiClient } from "@/lib/api-client";
import type {
  AuditCategory,
  AuditMacroSummary,
  AuditProjectListItem,
  EvidenceGrade,
} from "@/types/audit";

const CATEGORIES: AuditCategory[] = [
  "MEGA_TRANSPORT",
  "ENERGY_POWER",
  "PORT_LOGISTICS",
  "SOCIAL_SAFETY",
  "EDUCATION_HEALTH",
  "GOVERNANCE_LEGAL",
  "SOVEREIGN_MACRO",
];

const GRADES: EvidenceGrade[] = ["A", "B", "C", "D"];
const PAGE_LIMIT = 6;

function formatSignedPct(val: string | number): string {
  const num = Number(val || 0);
  return `${num >= 0 ? "+" : ""}${num}%`;
}

export function ReportsCatalogClient({
  initialProjects,
  initialTotal,
  initialTotalPages,
  initialPage,
  initialSearch = "",
  initialCategory = "",
  initialGrade = "",
  initialSummary,
}: {
  initialProjects: AuditProjectListItem[];
  initialTotal: number;
  initialTotalPages: number;
  initialPage: number;
  initialSearch?: string;
  initialCategory?: string;
  initialGrade?: string;
  initialSummary: AuditMacroSummary | null;
}) {
  const [projects, setProjects] =
    React.useState<AuditProjectListItem[]>(initialProjects);
  const [summary] = React.useState<AuditMacroSummary | null>(initialSummary);
  const [search, setSearch] = React.useState(initialSearch);
  const [category, setCategory] = React.useState<string>(initialCategory);
  const [grade, setGrade] = React.useState<string>(initialGrade);

  const [currentPage, setCurrentPage] = React.useState(initialPage);
  const [loadedUpToPage, setLoadedUpToPage] = React.useState(initialPage);
  const [totalPages, setTotalPages] = React.useState(initialTotalPages);
  const [total, setTotal] = React.useState(initialTotal);

  const [loadingPage, setLoadingPage] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);

  const isFirstRender = React.useRef(true);
  const requestSeqRef = React.useRef(0);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const gridTopRef = React.useRef<HTMLDivElement | null>(null);

  const fetchPage = React.useCallback(
    async (targetPage: number, mode: "replace" | "append") => {
      const seq = ++requestSeqRef.current;
      if (mode === "append") setLoadingMore(true);
      else setLoadingPage(true);

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(PAGE_LIMIT),
        });
        if (search.trim()) params.set("search", search.trim());
        if (category) params.set("category", category);
        if (grade) params.set("grade", grade);

        const res = await apiClient<{
          docs: AuditProjectListItem[];
          page: number;
          total: number;
          totalPages: number;
        }>(`/audit-reports?${params.toString()}`);

        if (seq !== requestSeqRef.current) return;

        const incoming = res.docs || [];
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);

        if (mode === "append") {
          setProjects((prev) => {
            const seen = new Set(prev.map((item) => item.id));
            const uniqueNext = incoming.filter((item) => !seen.has(item.id));
            return [...prev, ...uniqueNext];
          });
          setLoadedUpToPage(targetPage);
        } else {
          setProjects(incoming);
          setCurrentPage(targetPage);
          setLoadedUpToPage(targetPage);
        }
      } catch {
        if (seq === requestSeqRef.current && mode === "replace") {
          setProjects([]);
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setLoadingMore(false);
          setLoadingPage(false);
        }
      }
    },
    [search, category, grade],
  );

  // Re-fetch from page 1 whenever filters change
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchPage(1, "replace");
  }, [fetchPage]);

  const handleLoadMore = React.useCallback(() => {
    if (loadingMore || loadingPage) return;
    if (loadedUpToPage >= totalPages) return;
    fetchPage(loadedUpToPage + 1, "append");
  }, [fetchPage, loadingMore, loadingPage, loadedUpToPage, totalPages]);

  const handleJumpToPage = React.useCallback(
    (targetPage: number) => {
      if (targetPage < 1 || targetPage > totalPages) return;
      fetchPage(targetPage, "replace");
      gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [fetchPage, totalPages],
  );

  const handleScrollTop = React.useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Automatic Infinite Scroll via IntersectionObserver
  React.useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    if (loadedUpToPage >= totalPages) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: "220px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [handleLoadMore, loadedUpToPage, totalPages]);

  const gradeBadgeText = React.useMemo(() => {
    if (category || grade || search.trim()) {
      return `${total} matching filter`;
    }
    return `${summary?.policyScopeCount ?? 85}-point scope`;
  }, [category, grade, search, total, summary]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 pb-32 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100">
            অডিটকৃত জাতীয় মেগা-প্রকল্প ডসিয়ার ({total})
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {summary
              ? `${summary.policyScopeCount}-দফা উন্নয়ন ও নীতিমালা অডিট স্কোপ থেকে সংকলিত ${summary.totalReportBlocks}টি অডিট রিপোর্ট ব্লক`
              : "ক্যাটাগরি, এভিডেন্স গ্রেড অথবা শিরোনাম অনুযায়ী প্রকল্প খুঁজুন"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="প্রকল্প খুঁজুন..."
              className="pl-8 w-52 h-8 text-xs"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-200"
          >
            <option value="">সকল ক্যাটাগরি</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-200"
          >
            <option value="">সকল গ্রেড</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60">
            <span className="text-[11px] text-slate-400 block">রিপোর্ট ব্লক / স্কোপ</span>
            <span className="font-mono text-sm font-bold text-emerald-400">
              {summary.totalReportBlocks} / {summary.policyScopeCount}-দফা
            </span>
          </div>
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60">
            <span className="text-[11px] text-slate-400 block">মোট মূল / সংশোধিত ব্যয়</span>
            <span className="font-mono text-sm font-bold text-amber-400">
              ৳{Math.round(summary.totalOriginalCostBdt).toLocaleString()} → ৳
              {Math.round(summary.totalRevisedCostBdt).toLocaleString()} কো.
            </span>
          </div>
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60">
            <span className="text-[11px] text-slate-400 block">গড় ব্যয় পরিবর্তন</span>
            <span className="font-mono text-sm font-bold text-rose-400">
              {formatSignedPct(summary.avgCostIncreasePct)}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60">
            <span className="text-[11px] text-slate-400 block">গড় বাস্তবায়ন বিলম্ব</span>
            <span className="font-mono text-sm font-bold text-sky-400">
              {summary.avgDelayYears} বছর
            </span>
          </div>
        </div>
      )}

      <div ref={gridTopRef} className="scroll-mt-16" />

      {loadingPage ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          <span>ডসিয়ার লোড হচ্ছে...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="p-8 rounded-xl border border-slate-800 bg-slate-900/40 text-center text-xs text-slate-400">
          কোনো প্রকল্প পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <Link key={p.id} href={`/reports/${p.slug}`}>
              <Card className="h-full hover:border-emerald-500/40 transition-colors flex flex-col justify-between">
                <CardHeader className="p-4 pb-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      #{p.projectNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {p.category}
                      </Badge>
                      <Badge className="text-[10px]">Grade {p.overallGrade}</Badge>
                    </div>
                  </div>
                  <CardTitle className="text-sm font-bold text-slate-100 line-clamp-2">
                    {p.titleBn}
                  </CardTitle>
                  <p className="text-[11px] font-mono text-slate-500 line-clamp-1">
                    {p.titleEn}
                  </p>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-3">
                  <p className="text-xs text-slate-400 line-clamp-3">
                    {p.executiveSummary}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono pt-2 border-t border-slate-800">
                    <span className="text-slate-400">
                      ৳{Number(p.originalCostBdt).toLocaleString()} → ৳
                      {Number(p.revisedCostBdt).toLocaleString()} কো.
                    </span>
                    <span className="text-rose-400 text-right">
                      {formatSignedPct(p.costIncreasePct)} • {p.delayYears}y বিলম্ব
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-mono">
                      <Eye className="w-3.5 h-3.5" />
                      {(p.viewCount ?? 0).toLocaleString()} পাঠক
                    </span>
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {p.commentsCount ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Youtube className="w-3 h-3 text-rose-400" />
                        {p.approvedYoutubeVideosCount ?? 0}
                      </span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Infinite Scroll Sentinel + Status */}
      <div ref={sentinelRef} className="py-4 flex items-center justify-center">
        {loadingMore ? (
          <div className="inline-flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
            <span>আরও ডসিয়ার লোড হচ্ছে...</span>
          </div>
        ) : loadedUpToPage >= totalPages && projects.length > 0 ? (
          <span className="text-[11px] text-slate-500 font-mono">
            সকল {total}টি ডসিয়ার লোড সম্পন্ন হয়েছে
          </span>
        ) : null}
      </div>

      {/* Sticky Hybrid Pagination Dock (with collapse/expand toggle) */}
      <HybridPaginationDock
        loadedCount={projects.length}
        totalCount={total}
        currentPage={currentPage}
        loadedUpToPage={loadedUpToPage}
        totalPages={totalPages}
        loadingMore={loadingMore}
        loadingPage={loadingPage}
        badgeText={gradeBadgeText}
        onJumpToPage={handleJumpToPage}
        onLoadMore={handleLoadMore}
        onScrollTop={handleScrollTop}
      />
    </main>
  );
}
