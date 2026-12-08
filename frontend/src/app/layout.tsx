import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import {
  SITE_DESCRIPTION_BN,
  SITE_NAME_BN,
  SITE_TITLE_DEFAULT,
  SITE_URL,
} from "@/lib/seo";

export const viewport: Viewport = {
  themeColor: "#020617",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE_DEFAULT,
    template: `%s | ${SITE_NAME_BN}`,
  },
  description: SITE_DESCRIPTION_BN,
  applicationName: SITE_NAME_BN,
  keywords: [
    "বাংলাদেশ অবকাঠামো অডিট",
    "মেগা প্রকল্প ব্যয় বৃদ্ধি",
    "পদ্মা সেতু অডিট",
    "মেট্রোরেল অডিট",
    "কর্ণফুলী টানেল অডিট",
    "রূপপুর পারমাণবিক বিদ্যুৎ কেন্দ্র",
    "উন্নয়ন প্রকল্প মূল্যায়ন ২০০৯-২০২৪",
    "BD InfraAudit",
    "Bangladesh Megaprojects Audit",
  ],
  authors: [{ name: "BD InfraAudit Editorial & Research Desk" }],
  creator: "BD InfraAudit",
  publisher: "BD InfraAudit",
  alternates: {
    canonical: "/",
    languages: {
      "bn-BD": "/",
    },
  },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    alternateLocale: ["en_US"],
    url: SITE_URL,
    siteName: SITE_NAME_BN,
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION_BN,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "বিডি ইনফ্রাঅডিট — বাংলাদেশের জাতীয় অবকাঠামো অডিট ড্যাশবোর্ড",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION_BN,
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
