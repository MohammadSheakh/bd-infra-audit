import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SixteenPointMatrix } from "@/components/audit/SixteenPointMatrix";
import { DossierAnalyticsCard } from "@/components/charts/AuditCharts";
import { DossierViewCounter } from "@/components/engagement/DossierViewCounter";
import { CommentSection } from "@/components/engagement/CommentSection";
import { YoutubeVideoSection } from "@/components/engagement/YoutubeVideoSection";
import {
  ShieldCheck,
  FileSpreadsheet,
  Scale,
  BookOpen,
  AlertOctagon,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";
import {
  absoluteUrl,
  fetchAuditProjectBySlug,
  formatSignedPct,
  SITE_NAME_BN,
  truncateForMeta,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await fetchAuditProjectBySlug(slug);

  if (!project) {
    return {
      title: "ডসিয়ার পাওয়া যায়নি",
      description: "অনুরোধকৃত অবকাঠামো অডিট ডসিয়ারটি খুঁজে পাওয়া যায়নি।",
      robots: { index: false, follow: false },
    };
  }

  const title = `${project.titleBn} (#${project.projectNumber} • গ্রেড ${project.overallGrade})`;
  const costSummary = `মূল ব্যয় ৳${Number(project.originalCostBdt).toLocaleString()} কোটি → সংশোধিত ৳${Number(project.revisedCostBdt).toLocaleString()} কোটি (${formatSignedPct(project.costIncreasePct)}), বিলম্ব ${project.delayYears} বছর।`;
  const description = truncateForMeta(`${costSummary} ${project.executiveSummary}`, 160);
  const canonicalPath = `/reports/${project.slug}`;
  const ogImageUrl = `/reports/${project.slug}/opengraph-image`;

  return {
    title,
    description,
    keywords: [
      project.titleBn,
      project.titleEn,
      project.category,
      "বাংলাদেশ অবকাঠামো অডিট",
      "মেগা প্রকল্প ব্যয় ও বিলম্ব",
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME_BN,
      title: `${title} | ${SITE_NAME_BN}`,
      description,
      publishedTime: project.createdAt,
      modifiedTime: project.updatedAt || project.createdAt,
      section: project.category,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: project.titleBn,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME_BN}`,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await fetchAuditProjectBySlug(slug);
  if (!project) notFound();

  const canonicalUrl = absoluteUrl(`/reports/${project.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: project.titleBn,
        alternativeHeadline: project.titleEn,
        description: truncateForMeta(project.executiveSummary, 220),
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        inLanguage: "bn-BD",
        articleSection: project.category,
        datePublished: project.createdAt,
        dateModified: project.updatedAt || project.createdAt,
        image: absoluteUrl(`/reports/${project.slug}/opengraph-image`),
        author: {
          "@type": "Organization",
          name: SITE_NAME_BN,
        },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME_BN,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "হোম",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "সকল প্রকল্প ডসিয়ার",
            item: absoluteUrl("/reports"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.titleBn,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2 truncate pr-2">
          <span className="font-mono text-xs font-bold text-emerald-400">#{project.projectNumber}</span>
          <span className="truncate text-xs font-medium text-slate-300">{project.titleBn}</span>
        </div>
        <DossierViewCounter
          projectId={project.id}
          initialViews={project.viewCount ?? 0}
        />
      </div>

      <div className="mx-auto max-w-4xl px-4 pt-6 space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs">
              প্রকল্প নং: {project.projectNumber}
            </Badge>
            <Badge variant="outline" className="text-xs text-slate-400 border-slate-700">
              {project.category}
            </Badge>
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-xs">
              Overall Grade: {project.overallGrade}
            </Badge>
          </div>
          <h1 className="text-xl md:text-3xl font-extrabold tracking-tight text-slate-100">
            {project.titleBn}
          </h1>
          <p className="text-xs md:text-sm text-slate-400 font-mono">{project.titleEn}</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 block mb-0.5">মূল ব্যয়</span>
            <span className="font-mono font-bold text-slate-200">৳ {Number(project.originalCostBdt).toLocaleString()} কোটি</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">সংশোধিত ব্যয়</span>
            <span className="font-mono font-bold text-amber-400">৳ {Number(project.revisedCostBdt).toLocaleString()} কোটি</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">ব্যয় পরিবর্তন</span>
            <span className="font-mono font-bold text-rose-400">
              {formatSignedPct(project.costIncreasePct)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block mb-0.5">বাস্তবায়ন বিলম্ব</span>
            <span className="font-mono font-bold text-rose-400">{project.delayYears} বছর</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border-l-4 border-l-emerald-500 border border-slate-800 space-y-1.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> PART A: Executive Summary
          </h2>
          <p className="text-xs md:text-sm leading-relaxed text-slate-200 text-justify">
            {project.executiveSummary}
          </p>
        </div>

        <DossierAnalyticsCard
          originalCostBdt={Number(project.originalCostBdt)}
          revisedCostBdt={Number(project.revisedCostBdt)}
          costIncreasePct={Number(project.costIncreasePct)}
          delayYears={Number(project.delayYears)}
          dimensions={project.matrixDimensions || []}
        />

        {project.capitalFlightLinks && project.capitalFlightLinks.length > 0 && (
          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                পাচার ও আর্থিক রক্তক্ষরণ সংযোগ (Capital Flight Linkage)
              </h2>
              <Link
                href="/capital-flight"
                className="text-[11px] text-rose-300 hover:underline inline-flex items-center gap-1"
              >
                <span>$২৩৪ বিলিয়ন পাচার ড্যাশবোর্ড</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              এই প্রকল্পটি নিম্নলিখিত অর্থপাচার ও বৈদেশিক মুদ্রা ড্রেন চ্যানেলের সাথে সম্পর্কিত:
            </p>
            <div className="flex flex-wrap gap-2">
              {project.capitalFlightLinks.map((cf) => (
                <Link
                  key={cf.id}
                  href={`/capital-flight#${cf.slug}`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-rose-500/30 hover:border-rose-400 text-xs text-slate-200 transition-colors"
                >
                  <span className="font-semibold">{cf.titleBn}</span>
                  <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 font-mono text-[10px]">
                    {cf.amountRangeLabel || `$${cf.estimatedAmountUsdBillion}B`}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        <Tabs defaultValue="matrix" className="w-full">
          <TabsList className="w-full grid grid-cols-3 bg-slate-900 border border-slate-800 p-1">
            <TabsTrigger value="matrix" className="text-xs flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>১৬-পয়েন্ট অডিট</span>
            </TabsTrigger>
            <TabsTrigger value="narrative" className="text-xs flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>C.1–C.5 বিশ্লেষণ</span>
            </TabsTrigger>
            <TabsTrigger value="verdict" className="text-xs flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              <span>চূড়ান্ত রায়</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="matrix" className="pt-4 space-y-4">
            <SixteenPointMatrix dimensions={project.matrixDimensions || []} />
          </TabsContent>

          <TabsContent value="narrative" className="pt-4 space-y-5">
            {project.narratives?.map((section, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span className="text-emerald-400 font-mono">{section.code}:</span> {section.heading}
                </h3>
                <p className="text-xs md:text-sm leading-relaxed text-slate-300 text-justify">
                  {section.body}
                </p>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="verdict" className="pt-4 space-y-4">
            <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-2">
              <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4" /> PART D: Brutally Honest Verdict
              </h3>
              <p className="text-xs md:text-sm leading-relaxed text-slate-200 font-medium">
                {project.brutalVerdict}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                PART E: Sources & Evidence Base
              </h4>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-400">
                {project.evidenceSources?.map((src, i) => (
                  <li key={i}>{src.citation}</li>
                ))}
              </ul>
            </div>
          </TabsContent>
        </Tabs>

        {/* Approved Embedded YouTube Videos & User Suggestion Form */}
        <YoutubeVideoSection projectId={project.id} initialVideos={project.youtubeVideos || []} />

        {/* Categorized Community & Citizen Discourse */}
        <CommentSection
          projectId={project.id}
          initialComments={project.comments || []}
          isCommentsLocked={project.isCommentsLocked}
        />
      </div>
    </main>
  );
}
