import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "অ্যাডমিন মডারেটর কনসোল",
  description:
    "ব্যবহারকারীর প্রস্তাবিত YouTube ভিডিও অনুমোদন ও প্রজেক্ট ভোট নিয়ন্ত্রণ প্যানেল।",
  alternates: {
    canonical: "/admin",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

