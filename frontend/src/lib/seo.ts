import type {
  AuditMacroSummary,
  AuditProjectDetail,
  AuditProjectListItem,
  CapitalFlightDashboardData,
} from "@/types/audit";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://bd.sheakh.qzz.io"
).replace(/\/$/, "");

export const INTERNAL_API_URL = (
  process.env.INTERNAL_API_URL || "http://127.0.0.1:4003"
).replace(/\/$/, "");

export const SITE_NAME_BN = "বিডি ইনফ্রাঅডিট";
export const SITE_TITLE_DEFAULT =
  "বিডি ইনফ্রাঅডিট — বাংলাদেশের জাতীয় অবকাঠামো ও মেগা-প্রকল্প অডিট (২০০৯–২০২৪)";
export const SITE_DESCRIPTION_BN =
  "৮৫-দফা উন্নয়ন ও নীতিমালা অডিট স্কোপ থেকে সংকলিত ৫৩টি অডিট রিপোর্ট ব্লক: ১৬-পয়েন্ট মূল্যায়ন ম্যাট্রিক্স, ব্যয় বৃদ্ধি ও সময়ক্ষেপণ বিশ্লেষণ, নাগরিক ভোটিং ও ডকুমেন্টারি প্রমাণ।";

export function absoluteUrl(path = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? SITE_URL : `${SITE_URL}${normalized}`;
}

export function truncateForMeta(text: string, maxLength = 158): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function formatSignedPct(value: string | number): string {
  const num = Number(value || 0);
  return `${num >= 0 ? "+" : ""}${num}%`;
}

export async function fetchAuditSummary(): Promise<AuditMacroSummary | null> {
  try {
    const res = await fetch(`${INTERNAL_API_URL}/api/v1/audit-reports/summary`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function fetchAuditProjectsPage(
  params: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    grade?: string;
  } = {},
): Promise<{
  docs: AuditProjectListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 12),
  });
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.category?.trim()) qs.set("category", params.category.trim());
  if (params.grade?.trim()) qs.set("grade", params.grade.trim());

  try {
    const res = await fetch(`${INTERNAL_API_URL}/api/v1/audit-reports?${qs.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return { docs: [], page: 1, limit: 12, total: 0, totalPages: 1 };
    }
    const json = await res.json();
    return json?.data || { docs: [], page: 1, limit: 12, total: 0, totalPages: 1 };
  } catch {
    return { docs: [], page: 1, limit: 12, total: 0, totalPages: 1 };
  }
}

export async function fetchAllAuditProjects(): Promise<AuditProjectListItem[]> {
  const first = await fetchAuditProjectsPage({ page: 1, limit: 100 });
  const all = [...first.docs];
  for (let p = 2; p <= first.totalPages; p++) {
    const nextPage = await fetchAuditProjectsPage({ page: p, limit: 100 });
    all.push(...nextPage.docs);
  }
  return all;
}

export async function fetchAuditProjectBySlug(
  slug: string,
): Promise<AuditProjectDetail | null> {
  try {
    const res = await fetch(
      `${INTERNAL_API_URL}/api/v1/audit-reports/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function fetchCapitalFlightDashboard(): Promise<CapitalFlightDashboardData | null> {
  try {
    const res = await fetch(`${INTERNAL_API_URL}/api/v1/capital-flight`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

