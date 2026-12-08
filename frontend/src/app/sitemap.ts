import type { MetadataRoute } from "next";
import { absoluteUrl, fetchAllAuditProjects } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await fetchAllAuditProjects();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: absoluteUrl("/reports"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/capital-flight"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const reportRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: absoluteUrl(`/reports/${project.slug}`),
    lastModified: project.updatedAt
      ? new Date(project.updatedAt)
      : project.createdAt
        ? new Date(project.createdAt)
        : now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...reportRoutes];
}

