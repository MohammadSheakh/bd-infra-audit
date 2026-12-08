import * as React from "react";
import type { Metadata } from "next";
import { CapitalFlightClient } from "@/components/capital-flight/CapitalFlightClient";
import {
  absoluteUrl,
  fetchCapitalFlightDashboard,
  SITE_NAME_BN,
  SITE_URL,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const data = await fetchCapitalFlightDashboard();
  const usd = data?.summary?.totalEstimatedUsdBillion ?? 234;
  const title = `অর্থপাচার অডিট ($${usd} বিলিয়ন / ~২৮ লাখ কোটি টাকা) — ২০০৯–২০২৪`;
  const description = `ফিনান্সিয়াল টাইমস, শ্বেতপত্র কমিটি (২০২৪) ও GFI-এর তথ্যে ২০০৯–২০২৪ সময়ে বাংলাদেশ থেকে পাচার হওয়া ~$${usd} বিলিয়ন অর্থের ৫টি চ্যানেল, Sankey প্রবাহ ও মানি ট্রেইল ডসিয়ার।`;

  return {
    title,
    description,
    keywords: [
      "বাংলাদেশ অর্থপাচার অডিট",
      "২৩৪ বিলিয়ন ডলার পাচার",
      "Bangladesh Lost Billions",
      "Trade Misinvoicing Bangladesh",
      "White Paper Committee 2024",
      "S. Alam Islami Bank",
      "Saifuzzaman Chowdhury London",
    ],
    alternates: {
      canonical: "/capital-flight",
    },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: absoluteUrl("/capital-flight"),
      siteName: SITE_NAME_BN,
      title: `${title} | ${SITE_NAME_BN}`,
      description,
      images: [
        {
          url: "/capital-flight/opengraph-image",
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
      images: ["/capital-flight/opengraph-image"],
    },
  };
}

export default async function CapitalFlightPage() {
  const data = await fetchCapitalFlightDashboard();

  if (!data) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/60 text-sm text-slate-300">
          অর্থপাচার অডিট ডেটা এই মুহূর্তে লোড করা যাচ্ছে না। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
        </div>
      </main>
    );
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        "@id": `${SITE_URL}/capital-flight#dataset`,
        name: "Bangladesh Illicit Financial Outflows & Capital Flight Audit (2009–2024)",
        description:
          "Sector-by-sector audit of ~$234B in illicit capital outflows compiled from Financial Times, GFI, White Paper Committee (2024), and BFIU filings.",
        url: absoluteUrl("/capital-flight"),
        inLanguage: ["bn-BD", "en"],
        temporalCoverage: "2009/2024",
        spatialCoverage: "Bangladesh",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "হোম", item: absoluteUrl("/") },
          {
            "@type": "ListItem",
            position: 2,
            name: "অর্থপাচার অডিট ($234B)",
            item: absoluteUrl("/capital-flight"),
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CapitalFlightClient data={data} />
    </>
  );
}

