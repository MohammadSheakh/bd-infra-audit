import * as React from "react";
import type { Metadata } from "next";
import { ReportsCatalogClient } from "@/components/reports/ReportsCatalogClient";
import {
  absoluteUrl,
  fetchAuditProjectsPage,
  fetchAuditSummary,
  SITE_NAME_BN,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const summary = await fetchAuditSummary();
  const blocks = summary?.totalReportBlocks ?? 53;
  const scope = summary?.policyScopeCount ?? 85;

  const title = `সকল প্রকল্প ডসিয়ার (${blocks}টি অডিট রিপোর্ট ব্লক)`;
  const description = `${scope}-দফা জাতীয় উন্নয়ন ও নীতিমালা অডিট স্কোপ থেকে সংকলিত ${blocks}টি প্রকল্প ও নীতিমালার মূল ব্যয়, সংশোধিত ব্যয়, বাস্তবায়ন বিলম্ব এবং ১৬-পয়েন্ট অডিট গ্রেড তালিকা।`;

  return {
    title,
    description,
    alternates: {
      canonical: "/reports",
    },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      url: absoluteUrl("/reports"),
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

export default async function ReportsCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    search?: string;
    category?: string;
    grade?: string;
  }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const search = sp.search || "";
  const category = sp.category || "";
  const grade = sp.grade || "";

  const [summary, listRes] = await Promise.all([
    fetchAuditSummary(),
    fetchAuditProjectsPage({ page, limit: 6, search, category, grade }),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "অডিটকৃত জাতীয় মেগা-প্রকল্প ডসিয়ার তালিকা",
    url: absoluteUrl("/reports"),
    inLanguage: "bn-BD",
    numberOfItems: listRes.total,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ReportsCatalogClient
        initialProjects={listRes.docs}
        initialTotal={listRes.total}
        initialTotalPages={listRes.totalPages}
        initialPage={listRes.page}
        initialSearch={search}
        initialCategory={category}
        initialGrade={grade}
        initialSummary={summary}
      />
    </>
  );
}
