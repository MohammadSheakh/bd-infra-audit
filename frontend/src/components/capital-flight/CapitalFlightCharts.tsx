"use client";

import * as React from "react";
import { ArrowRight, GitBranch, PieChart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  CapitalFlightSectorBreakdown,
  MoneyLaunderingSector,
} from "@/types/audit";

const SECTOR_COLORS: Record<
  MoneyLaunderingSector,
  { stroke: string; bg: string; badge: string; shortBn: string }
> = {
  TRADE_MISINVOICING: {
    stroke: "#f43f5e",
    bg: "bg-rose-500/20 border-rose-500/40 hover:bg-rose-500/30",
    badge: "bg-rose-500/20 text-rose-300 border-rose-500/30",
    shortBn: "বাণিজ্য মিস-ইনভয়েসিং",
  },
  CAPACITY_CHARGE_ENERGY: {
    stroke: "#f59e0b",
    bg: "bg-amber-500/20 border-amber-500/40 hover:bg-amber-500/30",
    badge: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    shortBn: "বিদ্যুৎ ও মেগা-প্রকল্প",
  },
  HUNDI_CURB_DIGITAL: {
    stroke: "#8b5cf6",
    bg: "bg-violet-500/20 border-violet-500/40 hover:bg-violet-500/30",
    badge: "bg-violet-500/20 text-violet-300 border-violet-500/30",
    shortBn: "হুন্ডি ও কার্ব মার্কেট",
  },
  BANKING_LOOT: {
    stroke: "#0ea5e9",
    bg: "bg-sky-500/20 border-sky-500/40 hover:bg-sky-500/30",
    badge: "bg-sky-500/20 text-sky-300 border-sky-500/30",
    shortBn: "ব্যাংকিং খাত লুণ্ঠন",
  },
  MEGA_PROJECT_PROCUREMENT: {
    stroke: "#10b981",
    bg: "bg-emerald-500/20 border-emerald-500/40 hover:bg-emerald-500/30",
    badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    shortBn: "ক্রয় ঘুষ ও ট্যাক্স ফাঁকি",
  },
};

export function CapitalFlightCharts({
  sectorBreakdown,
  totalUsdBillion,
  selectedSector,
  onSelectSector,
}: {
  sectorBreakdown: CapitalFlightSectorBreakdown[];
  totalUsdBillion: number;
  selectedSector: MoneyLaunderingSector | null;
  onSelectSector: (sector: MoneyLaunderingSector | null) => void;
}) {
  const [viewMode, setViewMode] = React.useState<"treemap" | "donut">("treemap");

  const sorted = [...sectorBreakdown].sort(
    (a, b) => b.estimatedAmountUsdBillion - a.estimatedAmountUsdBillion,
  );
  const totalUsd = totalUsdBillion || 234;

  // Donut geometry
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  // Sankey fixed layout geometry (viewBox 900 x 360)
  const origins = [
    { id: "lc", label: "আমদানি-রপ্তানি এলসি ও রিজার্ভ", y: 45 },
    { id: "budget", label: "উদ্বৃত্ত বাজেট ও মেগা-প্রকল্প", y: 125 },
    { id: "bank", label: "ব্যাংক আমানত ও খেলাপি ঋণ", y: 205 },
    { id: "remit", label: "রেমিট্যান্স ও সরকারি ক্রয় কমিশন", y: 285 },
  ];

  const channels: Array<{
    sector: MoneyLaunderingSector;
    y: number;
    originIdx: number;
    destIdxs: number[];
  }> = [
    { sector: "TRADE_MISINVOICING", y: 38, originIdx: 0, destIdxs: [1, 2, 0] },
    { sector: "CAPACITY_CHARGE_ENERGY", y: 108, originIdx: 1, destIdxs: [1, 5] },
    { sector: "HUNDI_CURB_DIGITAL", y: 178, originIdx: 3, destIdxs: [2, 3, 1] },
    { sector: "BANKING_LOOT", y: 248, originIdx: 2, destIdxs: [1, 2, 0] },
    { sector: "MEGA_PROJECT_PROCUREMENT", y: 318, originIdx: 3, destIdxs: [0, 4, 3] },
  ];

  const destinations = [
    { id: "uk", label: "যুক্তরাজ্য (লন্ডন)", y: 34 },
    { id: "sg", label: "সিঙ্গাপুর", y: 92 },
    { id: "ae", label: "আরব আমিরাত (দুবাই)", y: 150 },
    { id: "my", label: "মালয়েশিয়া (MM2H)", y: 208 },
    { id: "ca", label: "কানাডা (টরন্টো)", y: 266 },
    { id: "ch", label: "সুইজারল্যান্ড / BVI", y: 324 },
  ];

  const channelMap = new Map(sorted.map((s) => [s.sector, s]));

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Interactive $234B Treemap / Donut Chart */}
        <Card className="lg:col-span-5 bg-slate-900/75 border-slate-800">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-rose-400" />
                ${totalUsd}B পাচারের খাতভিত্তিক মানচিত্র
              </CardTitle>
              <p className="text-[11px] text-slate-400 mt-0.5">
                যেকোনো খাতে ক্লিক করে ডসিয়ার ফিল্টার করুন
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("treemap")}
                className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                  viewMode === "treemap"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Treemap
              </button>
              <button
                type="button"
                onClick={() => setViewMode("donut")}
                className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                  viewMode === "donut"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Donut
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-4 pt-2 space-y-3">
            {viewMode === "treemap" ? (
              <div className="grid grid-cols-6 gap-2 min-h-[240px]">
                {sorted.map((item, idx) => {
                  const style = SECTOR_COLORS[item.sector];
                  const isActive = selectedSector === item.sector;
                  const colSpan =
                    idx === 0
                      ? "col-span-6 sm:col-span-4"
                      : idx === 1
                        ? "col-span-6 sm:col-span-2"
                        : "col-span-6 sm:col-span-2";
                  return (
                    <button
                      key={item.sector}
                      type="button"
                      onClick={() =>
                        onSelectSector(isActive ? null : item.sector)
                      }
                      className={`${colSpan} p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${style.bg} ${
                        isActive
                          ? "ring-2 ring-white/80 scale-[1.01]"
                          : selectedSector
                            ? "opacity-45"
                            : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-100 leading-snug">
                          {style.shortBn}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-white">
                          {item.sharePct}%
                        </span>
                      </div>
                      <div className="pt-2">
                        <div className="font-mono text-base font-black text-white">
                          ${item.estimatedAmountUsdBillion}B
                        </div>
                        <div className="text-[10px] font-mono text-slate-300">
                          {item.amountRangeLabel || ""} • ৳
                          {(item.estimatedAmountBdtCrore / 100000).toFixed(2)} লাখ কোটি
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4 py-2">
                <svg
                  viewBox="0 0 140 140"
                  className="w-36 h-36 shrink-0"
                  role="img"
                  aria-label="234 billion capital flight donut chart"
                >
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="18"
                  />
                  {sorted.map((item) => {
                    const fraction = item.estimatedAmountUsdBillion / totalUsd;
                    const dashArray = `${fraction * circumference} ${circumference}`;
                    const dashOffset = -cumulative * circumference;
                    cumulative += fraction;
                    const isActive =
                      !selectedSector || selectedSector === item.sector;
                    return (
                      <circle
                        key={item.sector}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={SECTOR_COLORS[item.sector].stroke}
                        strokeWidth={selectedSector === item.sector ? "21" : "18"}
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        opacity={isActive ? 1 : 0.25}
                        transform="rotate(-90 70 70)"
                        className="cursor-pointer transition-all"
                        onClick={() =>
                          onSelectSector(
                            selectedSector === item.sector ? null : item.sector,
                          )
                        }
                      />
                    );
                  })}
                  <text
                    x="70"
                    y="67"
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="18"
                    fontWeight="800"
                  >
                    ${totalUsd}B
                  </text>
                  <text
                    x="70"
                    y="83"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9"
                  >
                    2009–2024
                  </text>
                </svg>

                <div className="w-full space-y-2">
                  {sorted.map((item) => {
                    const style = SECTOR_COLORS[item.sector];
                    const isActive = selectedSector === item.sector;
                    return (
                      <button
                        key={item.sector}
                        type="button"
                        onClick={() =>
                          onSelectSector(isActive ? null : item.sector)
                        }
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors ${
                          isActive
                            ? "border-white/50 bg-slate-800"
                            : "border-slate-800 bg-slate-950/60 hover:bg-slate-900"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: style.stroke }}
                          />
                          <span className="truncate text-slate-200">
                            {style.shortBn}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-200 shrink-0">
                          ${item.estimatedAmountUsdBillion}B ({item.sharePct}%)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. "The Mechanism Flow" (Interactive Sankey Diagram) */}
        <Card className="lg:col-span-7 bg-slate-900/75 border-slate-800">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-amber-400" />
              অর্থপাচার প্রক্রিয়া প্রবাহ (The Mechanism Flow — Sankey Diagram)
            </CardTitle>
            <p className="text-[11px] text-slate-400">
              বামে উৎস তহবিল → মাঝে পাচারের মাধ্যম → ডানে চূড়ান্ত গন্তব্য দেশ
            </p>
          </CardHeader>

          <CardContent className="p-4 pt-2">
            {/* Desktop & Tablet SVG Sankey (>=sm) */}
            <div className="hidden sm:block">
              <svg
                viewBox="0 0 900 360"
                className="w-full h-auto"
                role="img"
                aria-label="Capital flight mechanism Sankey flow diagram"
              >
                <text x="15" y="16" fill="#94a3b8" fontSize="11" fontWeight="700">
                  উৎস (ORIGIN POOLS)
                </text>
                <text x="370" y="16" fill="#94a3b8" fontSize="11" fontWeight="700">
                  চ্যানেল (CHANNELS)
                </text>
                <text x="720" y="16" fill="#94a3b8" fontSize="11" fontWeight="700">
                  গন্তব্য (DESTINATIONS)
                </text>

                {/* Cubic Bezier Flow Ribbons */}
                {channels.map((ch) => {
                  const row = channelMap.get(ch.sector);
                  const style = SECTOR_COLORS[ch.sector];
                  const orig = origins[ch.originIdx];
                  const isHighlighted =
                    !selectedSector || selectedSector === ch.sector;
                  const strokeW = row
                    ? Math.max(4, Math.min(18, row.estimatedAmountUsdBillion / 6))
                    : 5;

                  return (
                    <g
                      key={ch.sector}
                      opacity={isHighlighted ? 0.85 : 0.14}
                      className="transition-opacity cursor-pointer"
                      onClick={() =>
                        onSelectSector(
                          selectedSector === ch.sector ? null : ch.sector,
                        )
                      }
                    >
                      <path
                        d={`M 215 ${orig.y + 16} C 280 ${orig.y + 16}, 280 ${ch.y + 16}, 345 ${ch.y + 16}`}
                        fill="none"
                        stroke={style.stroke}
                        strokeWidth={strokeW}
                        strokeOpacity="0.45"
                      />
                      {ch.destIdxs.map((dIdx) => {
                        const dest = destinations[dIdx];
                        return (
                          <path
                            key={`${ch.sector}-${dest.id}`}
                            d={`M 555 ${ch.y + 16} C 625 ${ch.y + 16}, 625 ${dest.y + 14}, 695 ${dest.y + 14}`}
                            fill="none"
                            stroke={style.stroke}
                            strokeWidth={Math.max(2.5, strokeW / ch.destIdxs.length)}
                            strokeOpacity="0.45"
                          />
                        );
                      })}
                    </g>
                  );
                })}

                {/* Origin Nodes */}
                {origins.map((orig) => (
                  <g key={orig.id}>
                    <rect
                      x="10"
                      y={orig.y}
                      width="205"
                      height="34"
                      rx="8"
                      fill="#0f172a"
                      stroke="#334155"
                    />
                    <text
                      x="20"
                      y={orig.y + 21}
                      fill="#e2e8f0"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {orig.label}
                    </text>
                  </g>
                ))}

                {/* Channel Nodes */}
                {channels.map((ch) => {
                  const row = channelMap.get(ch.sector);
                  const style = SECTOR_COLORS[ch.sector];
                  const isActive = selectedSector === ch.sector;
                  return (
                    <g
                      key={ch.sector}
                      className="cursor-pointer"
                      onClick={() =>
                        onSelectSector(isActive ? null : ch.sector)
                      }
                    >
                      <rect
                        x="345"
                        y={ch.y}
                        width="210"
                        height="34"
                        rx="8"
                        fill={isActive ? "#1e293b" : "#020617"}
                        stroke={style.stroke}
                        strokeWidth={isActive ? "2" : "1.2"}
                      />
                      <text
                        x="355"
                        y={ch.y + 21}
                        fill="#f8fafc"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {`${style.shortBn} ($${row?.estimatedAmountUsdBillion ?? 0}B)`}
                      </text>
                    </g>
                  );
                })}

                {/* Destination Nodes */}
                {destinations.map((dest) => (
                  <g key={dest.id}>
                    <rect
                      x="695"
                      y={dest.y}
                      width="195"
                      height="30"
                      rx="8"
                      fill="#0f172a"
                      stroke="#334155"
                    />
                    <text
                      x="706"
                      y={dest.y + 19}
                      fill="#cbd5e1"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {dest.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Mobile (<sm 375px): Clean Flow Cards */}
            <div className="sm:hidden space-y-2.5">
              {sorted.map((item) => {
                const style = SECTOR_COLORS[item.sector];
                const isActive = selectedSector === item.sector;
                return (
                  <button
                    key={item.sector}
                    type="button"
                    onClick={() =>
                      onSelectSector(isActive ? null : item.sector)
                    }
                    className={`w-full p-3 rounded-xl border text-left space-y-1.5 ${
                      isActive
                        ? "border-white/60 bg-slate-800/80"
                        : "border-slate-800 bg-slate-950/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge className={`text-[10px] ${style.badge}`}>
                        {style.shortBn}
                      </Badge>
                      <span className="font-mono text-xs font-bold text-slate-100">
                        ${item.estimatedAmountUsdBillion}B
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-300">
                      <span>{item.sourcePoolBn}</span>
                      <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="text-amber-300">
                        {item.channelMechanismBn}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="text-emerald-300">
                        {item.destinationCountry}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

