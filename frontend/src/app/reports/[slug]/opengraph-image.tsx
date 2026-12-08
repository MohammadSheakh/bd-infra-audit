import { ImageResponse } from "next/og";
import { fetchAuditProjectBySlug, formatSignedPct } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const alt = "BD InfraAudit Project Dossier";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProjectOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await fetchAuditProjectBySlug(slug);

  const projectNumber = project?.projectNumber ?? 0;
  const title = project?.titleEn || slug.replace(/-/g, " ").toUpperCase();
  const category = project?.category || "INFRASTRUCTURE_AUDIT";
  const grade = project?.overallGrade || "B";
  const orig = project ? Number(project.originalCostBdt).toLocaleString("en-US") : "—";
  const rev = project ? Number(project.revisedCostBdt).toLocaleString("en-US") : "—";
  const pct = project ? formatSignedPct(project.costIncreasePct) : "—";
  const delay = project ? `${project.delayYears} yrs` : "—";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #020617 0%, #0f172a 60%, #1e1b4b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: 999,
                background: "rgba(16,185,129,0.18)",
                border: "1px solid rgba(16,185,129,0.45)",
                color: "#6ee7b7",
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              {`DOSSIER #${projectNumber}`}
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: 999,
                background: "rgba(99,102,241,0.18)",
                border: "1px solid rgba(99,102,241,0.45)",
                color: "#a5b4fc",
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              {category}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 20px",
              borderRadius: 12,
              background: "rgba(245,158,11,0.16)",
              border: "1px solid rgba(245,158,11,0.45)",
              color: "#fcd34d",
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            {`GRADE ${grade}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", fontSize: 48, fontWeight: 800, lineHeight: 1.15, color: "#f8fafc" }}>
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#94a3b8" }}>
            {"BD InfraAudit • 16-Point Evidence Matrix & Public Accountability Dossier"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 20 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 22px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.9)",
              border: "1px solid #1e293b",
              flex: 1,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"ORIGINAL COST (BDT Cr)"}</span>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#e2e8f0" }}>{orig}</span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 22px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.9)",
              border: "1px solid #1e293b",
              flex: 1,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"REVISED COST (BDT Cr)"}</span>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#fbbf24" }}>{rev}</span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 22px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.9)",
              border: "1px solid #1e293b",
              minWidth: 200,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"COST CHANGE"}</span>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#fb7185" }}>{pct}</span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 22px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.9)",
              border: "1px solid #1e293b",
              minWidth: 180,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"DELAY"}</span>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#38bdf8" }}>{delay}</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
