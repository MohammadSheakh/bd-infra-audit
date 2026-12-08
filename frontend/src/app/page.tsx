import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, Clock, TrendingUp, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MacroAnalyticsCharts } from "@/components/charts/AuditCharts";
import {
  absoluteUrl,
  fetchAuditProjectsPage,
  fetchAuditSummary,
  formatSignedPct,
  SITE_NAME_BN,
  SITE_URL,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const summary = await fetchAuditSummary();
  const blocks = summary?.totalReportBlocks ?? 53;
  const scope = summary?.policyScopeCount ?? 85;
  const avgIncrease = summary?.avgCostIncreasePct ?? 0;
  const avgDelay = summary?.avgDelayYears ?? 0;

  const title = "জাতীয় অবকাঠামো অডিট ড্যাশবোর্ড — মেগা-প্রকল্প মূল্যায়ন (২০০৯–২০২৪)";
  const description = `${scope}-দফা উন্নয়ন স্কোপ থেকে সংকলিত ${blocks}টি অডিট রিপোর্ট ব্লক। গড় ব্যয় পরিবর্তন ${avgIncrease >= 0 ? "+" : ""}${avgIncrease}% ও গড় বিলম্ব ${avgDelay} বছর—১৬-পয়েন্ট ম্যাট্রিক্স, নাগরিক ভোট ও ভিডিও প্রমাণ।`;

  return {
    title: {
      absolute: `${title} | ${SITE_NAME_BN}`,
    },
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      url: absoluteUrl("/"),
      siteName: SITE_NAME_BN,
      title: `${title} | ${SITE_NAME_BN}`,
      description,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME_BN}`,
      description,
      images: ["/opengraph-image"],
    },
  };
}

export default async function HomePage() {
  const [summary, listRes] = await Promise.all([
    fetchAuditSummary(),
    fetchAuditProjectsPage({ page: 1, limit: 6 }),
  ]);

  const featured = listRes.docs;
  const totalCount = summary?.totalReportBlocks ?? listRes.total ?? 0;
  const scopeCount = summary?.policyScopeCount ?? 85;
  const totalOriginal = summary?.totalOriginalCostBdt ?? 0;
  const totalRevised = summary?.totalRevisedCostBdt ?? 0;
  const avgIncrease = summary?.avgCostIncreasePct ?? 0;
  const avgDelay = summary?.avgDelayYears ?? 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME_BN,
        inLanguage: "bn-BD",
        description: `${scopeCount}-দফা উন্নয়ন ও নীতিমালা অডিট স্কোপ থেকে সংকলিত ${totalCount}টি অডিট রিপোর্ট ব্লক।`,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/reports?search={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Dataset",
        "@id": `${SITE_URL}/#dataset`,
        name: "Bangladesh National Infrastructure & Policy Audit Dataset (2009–2024)",
        description: `${totalCount} evidence-based audit dossiers compiled from an ${scopeCount}-point infrastructure and public policy audit scope.`,
        url: absoluteUrl("/reports"),
        inLanguage: ["bn-BD", "en"],
        temporalCoverage: "2009/2024",
        spatialCoverage: "Bangladesh",
      },
    ],
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/20 p-6 md:p-10 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="text-xs">Bangladesh Infrastructure Audit (2009–2024)</Badge>
          <Badge variant="outline" className="text-xs text-slate-300 border-slate-700">
            {totalCount} Report Blocks • {scopeCount}-Point Policy Audit Scope
          </Badge>
        </div>
        <h1 className="text-2xl md:text-4xl font-black tracking-tight text-slate-100 max-w-3xl">
          বাংলাদেশের জাতীয় অবকাঠামো প্রকল্পের তথ্যভিত্তিক অডিট ও নাগরিক মূল্যায়ন
        </h1>
        <p className="text-sm md:text-base text-slate-300 max-w-2xl leading-relaxed">
          {scopeCount}-দফা উন্নয়ন ও নীতিমালা অডিট স্কোপ থেকে সংকলিত {totalCount}টি অডিট রিপোর্ট ব্লক—১৬-পয়েন্ট অডিট ম্যাট্রিক্স, ব্যয় বৃদ্ধি ও সময়ক্ষেপণ বিশ্লেষণ, রিয়েল-টাইম নাগরিক ভোটিং এবং অ্যাডমিন-অনুমোদিত ডকুমেন্টারি ভিডিও প্রমাণ।
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button asChild>
            <Link href="/reports" className="gap-2">
              <span>সকল প্রকল্প ডসিয়ার দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
          <Button asChild variant="destructive">
            <Link href="/capital-flight">
              ~$২৩৪ বিলিয়ন অর্থপাচার অডিট
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin">অ্যাডমিন মডারেটর কনসোল</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              অডিট রিপোর্ট ব্লক
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black font-mono text-slate-100">
              {totalCount}{" "}
              <span className="text-xs font-normal text-slate-400">
                / {scopeCount}-দফা স্কোপ
              </span>
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              মোট মূল প্রাক্কলিত ব্যয়: ৳ {Math.round(totalOriginal).toLocaleString()} কোটি
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-400 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              সংশোধিত মোট ব্যয়
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black font-mono text-amber-400">
              ৳ {Math.round(totalRevised).toLocaleString()} কোটি
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              ডাটাবেসে সংরক্ষিত সকল ডসিয়ারের সম্মিলিত ব্যয়
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-400 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-rose-400" />
              গড় ব্যয় পরিবর্তন
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black font-mono text-rose-400">
              {avgIncrease >= 0 ? "+" : ""}
              {avgIncrease.toFixed(1)}%
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              মূল ডিপিপি বনাম সংশোধিত ব্যয়ের ডসিয়ার গড়
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-400" />
              গড় সময় বিলম্ব
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black font-mono text-sky-400">
              {avgDelay.toFixed(1)} বছর
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              নির্ধারিত সময়সীমার তুলনায় গড় বিচ্যুতি
            </p>
          </CardContent>
        </Card>
      </section>

      <MacroAnalyticsCharts summary={summary} />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-100">
            সাম্প্রতিক ও গুরুত্বপূর্ণ অডিট ডসিয়ার
          </h2>
          <Link href="/reports" className="text-xs text-emerald-400 hover:underline">
            সবগুলো দেখুন →
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/50 text-xs text-slate-400">
            ব্যাকএন্ড API থেকে প্রকল্পের তথ্য লোড করা যাচ্ছে না বা ডাটাবেস এখনো সিড করা হয়নি।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map((proj) => (
              <Link key={proj.id} href={`/reports/${proj.slug}`}>
                <Card className="h-full hover:border-emerald-500/40 transition-colors">
                  <CardHeader className="p-4 pb-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-400">
                        #{proj.projectNumber}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Grade {proj.overallGrade}
                      </Badge>
                    </div>
                    <CardTitle className="text-sm font-bold text-slate-100 line-clamp-2">
                      {proj.titleBn}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0 space-y-3">
                    <p className="text-xs text-slate-400 line-clamp-3">
                      {proj.executiveSummary}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-2 border-t border-slate-800">
                      <span className="text-slate-400">
                        মূল: ৳{Number(proj.originalCostBdt).toLocaleString()} কো.
                      </span>
                      <span className="text-amber-400 text-right">
                        সংশোধিত: ৳{Number(proj.revisedCostBdt).toLocaleString()} কো.
                      </span>
                      <span className="text-rose-400">
                        {formatSignedPct(proj.costIncreasePct)} ব্যয়
                      </span>
                      <span className="text-sky-400 text-right">
                        {proj.delayYears} বছর বিলম্ব
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
