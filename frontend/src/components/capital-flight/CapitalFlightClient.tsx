"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  Globe2,
  Landmark,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CapitalFlightCharts } from "@/components/capital-flight/CapitalFlightCharts";
import type {
  CapitalFlightDashboardData,
  MoneyLaunderingSector,
} from "@/types/audit";

const SECTOR_LABELS: Record<MoneyLaunderingSector, string> = {
  TRADE_MISINVOICING: "বাণিজ্য মিস-ইনভয়েসিং",
  BANKING_LOOT: "ব্যাংকিং খাত লুণ্ঠন",
  CAPACITY_CHARGE_ENERGY: "বিদ্যুৎ ও মেগা-প্রকল্প",
  MEGA_PROJECT_PROCUREMENT: "সরকারি ক্রয় ও ঘুষ",
  HUNDI_CURB_DIGITAL: "হুন্ডি ও কার্ব মার্কেট",
};

export function CapitalFlightClient({
  data,
}: {
  data: CapitalFlightDashboardData;
}) {
  const [selectedSector, setSelectedSector] =
    React.useState<MoneyLaunderingSector | null>(null);
  const [search, setSearch] = React.useState("");

  const filteredChannels = React.useMemo(() => {
    return data.sectorChannels.filter((c) => {
      if (selectedSector && c.sector !== selectedSector) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        c.titleBn.toLowerCase().includes(q) ||
        c.titleEn.toLowerCase().includes(q) ||
        c.methodologySummary.toLowerCase().includes(q) ||
        c.destinationCountry.toLowerCase().includes(q) ||
        c.keyEntitiesExposed.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [data.sectorChannels, selectedSector, search]);

  const filteredDossiers = React.useMemo(() => {
    return data.entityDossiers.filter((d) => {
      if (selectedSector && d.sector !== selectedSector) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        d.titleBn.toLowerCase().includes(q) ||
        d.titleEn.toLowerCase().includes(q) ||
        d.methodologySummary.toLowerCase().includes(q) ||
        d.destinationCountry.toLowerCase().includes(q) ||
        d.keyEntitiesExposed.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [data.entityDossiers, selectedSector, search]);

  const totalLakhCrore = (data.summary.totalEstimatedBdtCrore / 100000).toFixed(2);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-rose-500/30 bg-gradient-to-br from-slate-900 via-slate-950 to-rose-950/20 p-6 md:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-xs">
            Bangladesh&apos;s Lost Billions ({data.summary.timeSpan})
          </Badge>
          <Badge variant="outline" className="text-xs border-slate-700 text-slate-300">
            FT Documentary • White Paper Committee • GFI • BFIU
          </Badge>
        </div>

        <h1 className="text-2xl md:text-4xl font-black tracking-tight text-slate-100">
          বাংলাদেশ থেকে পাচার হওয়া ~$২৩৪ বিলিয়ন (প্রায় ২৮ লাখ কোটি টাকা) অর্থের অডিট ড্যাশবোর্ড
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-3xl leading-relaxed">
          ফিনান্সিয়াল টাইমস (FT)-এর ডকুমেন্টারি, বাংলাদেশ ব্যাংক গঠিত শ্বেতপত্র কমিটি (২০২৪) এবং গ্লোবাল ফাইন্যান্সিয়াল ইন্টিগ্রিটি (GFI)-এর গবেষণার ভিত্তিতে ২০০৯–২০২৪ সময়ে পাঁচটি প্রধান কাঠামোগত চ্যানেল দিয়ে বিদেশে পাচার হওয়া অর্থের খাতভিত্তিক বিভাজন, প্রক্রিয়া প্রবাহ ও প্রামাণ্য মানি ট্রেইল ডসিয়ার।
        </p>

        {/* Macro KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">মোট আনুমানিক পাচার (USD)</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-rose-400">
              ~${data.summary.totalEstimatedUsdBillion}B
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">টাকায় আনুমানিক সমতুল্য</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-amber-400">
              ~{totalLakhCrore} লাখ কো. ৳
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">কাঠামোগত চ্যানেল / ডসিয়ার</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-emerald-400">
              {data.summary.sectorChannelCount} খাত • {data.summary.entityDossierCount} কেস
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">প্রধান গন্তব্য অঞ্চল</span>
            <span className="font-mono text-xl sm:text-2xl font-black text-sky-400">
              {data.summary.destinationCount}টি দেশ/হ্যাভেন
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Treemap / Donut + Sankey Flow */}
      <CapitalFlightCharts
        sectorBreakdown={data.sectorBreakdown}
        totalUsdBillion={data.summary.totalEstimatedUsdBillion}
        selectedSector={selectedSector}
        onSelectSector={setSelectedSector}
      />

      {/* Search & Sector Filter Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-800 bg-slate-900/60">
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="সত্তা, দেশ বা পদ্ধতি খুঁজুন (যেমন: S. Alam, London)..."
            className="pl-8 h-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={selectedSector === null ? "default" : "outline"}
            onClick={() => setSelectedSector(null)}
            className="h-7 text-[11px]"
          >
            সকল খাত
          </Button>
          {(Object.keys(SECTOR_LABELS) as MoneyLaunderingSector[]).map((sec) => (
            <Button
              key={sec}
              type="button"
              size="sm"
              variant={selectedSector === sec ? "default" : "outline"}
              onClick={() =>
                setSelectedSector(selectedSector === sec ? null : sec)
              }
              className="h-7 text-[11px]"
            >
              {SECTOR_LABELS[sec]}
            </Button>
          ))}
          {(selectedSector || search) && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelectedSector(null);
                setSearch("");
              }}
              className="h-7 text-[11px] text-rose-400 gap-1"
            >
              <X className="w-3 h-3" />
              রিসেট
            </Button>
          )}
        </div>
      </section>

      {/* Money Trail Dossiers */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            প্রামাণ্য মানি ট্রেইল ডসিয়ার (Money Trail Dossiers)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            এফটি ডকুমেন্টারি, শ্বেতপত্র ও বিএফআইইউ নথিতে চিহ্নিত নির্দিষ্ট গোষ্ঠী ও পাচার ট্রেইল
          </p>
        </div>

        {filteredDossiers.length === 0 ? (
          <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/40 text-xs text-slate-400">
            ফিল্টার অনুযায়ী কোনো মানি ট্রেইল ডসিয়ার পাওয়া যায়নি।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDossiers.map((dossier) => (
              <Card
                key={dossier.id}
                id={dossier.slug}
                className="bg-slate-900/75 border-slate-800 flex flex-col justify-between"
              >
                <CardHeader className="p-4 pb-2 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {SECTOR_LABELS[dossier.sector]}
                    </Badge>
                    <span className="font-mono text-xs font-extrabold text-rose-400">
                      {dossier.amountRangeLabel ||
                        `$${dossier.estimatedAmountUsdBillion}B`}
                    </span>
                  </div>
                  <CardTitle className="text-base font-bold text-slate-100">
                    {dossier.titleBn}
                  </CardTitle>
                  <p className="text-[11px] font-mono text-slate-400">
                    {dossier.titleEn}
                  </p>
                </CardHeader>

                <CardContent className="p-4 pt-1 space-y-3">
                  <p className="text-xs leading-relaxed text-slate-300">
                    {dossier.methodologySummary}
                  </p>

                  <div className="text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-300">গন্তব্য: </span>
                    {dossier.destinationCountry}
                  </div>

                  {dossier.keyEntitiesExposed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {dossier.keyEntitiesExposed.map((entity) => (
                        <Badge
                          key={entity}
                          variant="secondary"
                          className="text-[10px] font-normal"
                        >
                          {entity}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {dossier.linkedProjects && dossier.linkedProjects.length > 0 && (
                    <div className="pt-2 border-t border-slate-800 space-y-1.5">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold block">
                        সংশ্লিষ্ট মেগা-প্রকল্প ডসিয়ার:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {dossier.linkedProjects.map((proj) => (
                          <Link
                            key={proj.id}
                            href={`/reports/${proj.slug}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-300 hover:bg-emerald-900/40"
                          >
                            <span className="font-mono font-bold">
                              #{proj.projectNumber}
                            </span>
                            <span className="truncate max-w-[180px]">
                              {proj.titleBn}
                            </span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 5 Structural Channels Table / Cards */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-400" />
            খাতভিত্তিক বিভাজন ও পাচার মেকানিজম (৫টি মূল চ্যানেল)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            মোট ~$২৩৪ বিলিয়ন (২০০৯–২০২৪) পাচারের খাতভিত্তিক কাঠামোগত বিশ্লেষণ
          </p>
        </div>

        <div className="space-y-3">
          {filteredChannels.map((ch) => (
            <Card
              key={ch.id}
              id={ch.slug}
              className="bg-slate-900/60 border-slate-800"
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-100">
                      {ch.titleBn}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400">
                      {ch.titleEn}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 font-mono text-xs">
                      {ch.amountRangeLabel || `$${ch.estimatedAmountUsdBillion}B`}
                    </Badge>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      ~৳{(ch.estimatedAmountBdtCrore / 100000).toFixed(2)} লাখ কো.
                    </Badge>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {ch.methodologySummary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block">
                      প্রধান সত্তা ও নজির
                    </span>
                    <span className="text-slate-200">
                      {ch.keyEntitiesExposed.join(" • ")}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-[10px] text-slate-500 block">
                      প্রধান গন্তব্য
                    </span>
                    <span className="text-sky-300">{ch.destinationCountry}</span>
                  </div>
                </div>

                {ch.linkedProjects && ch.linkedProjects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-emerald-400 font-semibold mr-1">
                      সংযুক্ত প্রকল্প:
                    </span>
                    {ch.linkedProjects.map((proj) => (
                      <Link
                        key={proj.id}
                        href={`/reports/${proj.slug}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
                      >
                        <span className="font-mono text-emerald-400">
                          #{proj.projectNumber}
                        </span>
                        <span>{proj.titleBn}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Primary Destination Jurisdictions */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
          <Globe2 className="w-5 h-5 text-sky-400" />
          প্রধান গন্তব্য দেশ ও অর্থ রাখার মাধ্যম (Capital Flight Destinations)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.destinations.map((dest) => (
            <Card key={dest.rank} className="bg-slate-900/60 border-slate-800">
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-sky-400">
                    #{dest.rank}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {dest.country}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-100">
                  {dest.countryBn}
                </h3>
                <p className="text-xs text-slate-400">{dest.vehiclesBn}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Official Sources & Citations */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-400" />
          অফিসিয়াল সোর্স ও প্রামাণ্য রেফারেন্স (Official Sources)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.officialSources.map((src) => (
            <div
              key={src.id}
              className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-1"
            >
              <div className="text-xs font-bold text-emerald-300">{src.title}</div>
              <div className="text-xs text-slate-200 font-medium">
                {src.subtitle}
              </div>
              <div className="text-[11px] text-slate-400">{src.scope}</div>
            </div>
          ))}
        </div>
        <div className="flex items-start gap-2 pt-2 text-[11px] text-amber-300/90">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            উল্লেখ্য: ~$২৩৪ বিলিয়ন সংখ্যাটি শ্বেতপত্র কমিটি, GFI ও FT-এর ২০০৯–২০২৪ সময়কালের সামগ্রিক অনুমানের সমষ্টি; মানি ট্রেইল ডসিয়ার কার্ডগুলো সংশ্লিষ্ট খাতগুলোর অন্তর্ভুক্ত নির্দিষ্ট কেস স্টাডি হিসেবে প্রদর্শিত হয়েছে (দ্বৈত গণনা এড়িয়ে)।
          </span>
        </div>
      </section>
    </main>
  );
}

