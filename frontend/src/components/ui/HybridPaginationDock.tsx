"use client";

import * as React from "react";
import { ArrowUp, Code2, Loader2 } from "lucide-react";

interface HybridPaginationDockProps {
  loadedCount: number;
  totalCount: number;
  currentPage: number;
  loadedUpToPage: number;
  totalPages: number;
  loadingMore: boolean;
  loadingPage: boolean;
  badgeText?: string;
  onJumpToPage: (page: number) => void;
  onLoadMore: () => void;
  onScrollTop: () => void;
}

function buildPageTokens(current: number, total: number): Array<number | "ellipsis-left" | "ellipsis-right"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const tokens: Array<number | "ellipsis-left" | "ellipsis-right"> = [1];

  if (current > 3) {
    tokens.push("ellipsis-left");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    tokens.push(p);
  }

  if (current < total - 2) {
    tokens.push("ellipsis-right");
  }

  tokens.push(total);
  return tokens;
}

export function HybridPaginationDock({
  loadedCount,
  totalCount,
  currentPage,
  loadedUpToPage,
  totalPages,
  loadingMore,
  loadingPage,
  badgeText,
  onJumpToPage,
  onLoadMore,
  onScrollTop,
}: HybridPaginationDockProps) {
  const [collapsed, setCollapsed] = React.useState(false);

  const hasMoreToAppend = loadedUpToPage < totalPages;
  const pageTokens = React.useMemo(
    () => buildPageTokens(loadedUpToPage, totalPages),
    [loadedUpToPage, totalPages],
  );

  if (totalCount === 0) return null;

  if (collapsed) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Expand pagination controls"
          aria-label="Expand pagination controls"
          className="h-11 w-11 rounded-full bg-slate-900/95 border border-slate-700 text-slate-100 shadow-2xl backdrop-blur-md flex items-center justify-center hover:border-emerald-500/60 hover:text-emerald-300 transition-all"
        >
          <Code2 className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const activeDisplayPage = loadedUpToPage;

  return (
    <div className="fixed bottom-3 inset-x-0 z-40 px-3 pointer-events-none">
      <div className="mx-auto max-w-6xl pointer-events-auto rounded-2xl border border-slate-800/90 bg-slate-950/95 backdrop-blur-md shadow-2xl px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        {/* Left status cluster */}
        <div className="flex flex-wrap items-center justify-between lg:justify-start gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-100">
              Loaded <span className="font-mono text-emerald-400">{loadedCount}</span> of{" "}
              <span className="font-mono">{totalCount}</span> dossiers
            </span>
            {badgeText && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
                {badgeText}
              </span>
            )}
            <span className="text-slate-400 font-mono text-[11px]">
              · Page {currentPage === loadedUpToPage ? activeDisplayPage : `${currentPage}–${loadedUpToPage}`} of {totalPages}
            </span>
          </div>

          {/* Mobile quick collapse button */}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse pagination bar"
            aria-label="Collapse pagination bar"
            className="lg:hidden h-7 w-7 rounded-full bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center hover:border-emerald-500/50"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center numbered jump controls */}
        <div className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1 font-mono text-xs">
          <button
            type="button"
            disabled={loadingPage || activeDisplayPage <= 1}
            onClick={() => onJumpToPage(1)}
            title="First page"
            className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
          >
            &lt;&lt;&lt;
          </button>
          <button
            type="button"
            disabled={loadingPage || activeDisplayPage <= 1}
            onClick={() => onJumpToPage(Math.max(1, activeDisplayPage - 3))}
            title="Back 3 pages"
            className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
          >
            &lt;&lt;
          </button>
          <button
            type="button"
            disabled={loadingPage || activeDisplayPage <= 1}
            onClick={() => onJumpToPage(Math.max(1, activeDisplayPage - 1))}
            title="Previous page"
            className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
          >
            &lt;
          </button>

          {pageTokens.map((tok) => {
            if (tok === "ellipsis-left" || tok === "ellipsis-right") {
              return (
                <span key={tok} className="px-1 text-slate-500 select-none">
                  ..
                </span>
              );
            }
            const isActive = tok === activeDisplayPage;
            return (
              <button
                key={tok}
                type="button"
                disabled={loadingPage}
                onClick={() => onJumpToPage(tok)}
                className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-emerald-500 text-slate-950 font-bold shadow"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {tok}
              </button>
            );
          })}

          <button
            type="button"
            disabled={loadingPage || activeDisplayPage >= totalPages}
            onClick={() => onJumpToPage(Math.min(totalPages, activeDisplayPage + 1))}
            title="Next page"
            className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
          >
            &gt;
          </button>
          <button
            type="button"
            disabled={loadingPage || activeDisplayPage >= totalPages}
            onClick={() => onJumpToPage(Math.min(totalPages, activeDisplayPage + 3))}
            title="Forward 3 pages"
            className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
          >
            &gt;&gt;
          </button>
          <button
            type="button"
            disabled={loadingPage || activeDisplayPage >= totalPages}
            onClick={() => onJumpToPage(totalPages)}
            title="Last page"
            className="px-1.5 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
          >
            &gt;&gt;&gt;
          </button>
        </div>

        {/* Right actions cluster */}
        <div className="flex items-center justify-between lg:justify-end gap-2">
          <button
            type="button"
            onClick={onScrollTop}
            className="h-8 px-3 rounded-full border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1"
          >
            <ArrowUp className="w-3 h-3" />
            <span>Top</span>
          </button>

          <button
            type="button"
            disabled={!hasMoreToAppend || loadingMore || loadingPage}
            onClick={onLoadMore}
            className="h-8 px-3.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 disabled:opacity-50 disabled:pointer-events-none inline-flex items-center gap-1.5"
          >
            {(loadingMore || loadingPage) && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            )}
            <span>
              {loadingMore || loadingPage
                ? "Loading..."
                : hasMoreToAppend
                  ? "Load More"
                  : "All Loaded"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse pagination bar"
            aria-label="Collapse pagination bar"
            className="hidden lg:flex h-8 w-8 rounded-full bg-slate-100 text-slate-950 items-center justify-center hover:bg-emerald-400 transition-colors"
          >
            <Code2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

