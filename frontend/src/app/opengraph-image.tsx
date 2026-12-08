import { ImageResponse } from "next/og";
import { fetchAuditSummary } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const alt = "BD InfraAudit — Bangladesh National Infrastructure Audit (2009–2024)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const summary = await fetchAuditSummary();
  const blocks = summary?.totalReportBlocks ?? 53;
  const scope = summary?.policyScopeCount ?? 85;
  const avgOverrun = summary ? `+${summary.avgCostIncreasePct}%` : "Dynamic";
  const avgDelay = summary ? `${summary.avgDelayYears} yrs` : "Dynamic";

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
          background: "linear-gradient(135deg, #020617 0%, #0f172a 55%, #022c22 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(16,185,129,0.45)",
              background: "rgba(16,185,129,0.14)",
              color: "#6ee7b7",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {"BD INFRAAUDIT • 2009–2024"}
          </div>
          <div style={{ display: "flex", color: "#94a3b8", fontSize: 20 }}>
            {"bd.sheakh.qzz.io"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 54, fontWeight: 800, lineHeight: 1.15, color: "#f8fafc" }}>
            {"Bangladesh National Infrastructure Audit"}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#cbd5e1", lineHeight: 1.4 }}>
            {`Evidence-based 16-point audit dossiers, cost escalations, schedule delays, and public verification across ${blocks} compiled blocks (${scope}-point scope).`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 24 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "18px 24px",
              borderRadius: 16,
              background: "rgba(15,23,42,0.85)",
              border: "1px solid #1e293b",
              minWidth: 220,
            }}
          >
            <span style={{ fontSize: 16, color: "#94a3b8" }}>{"AUDITED BLOCKS"}</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#34d399" }}>
              {`${blocks} / ${scope}`}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "18px 24px",
              borderRadius: 16,
              background: "rgba(15,23,42,0.85)",
              border: "1px solid #1e293b",
              minWidth: 240,
            }}
          >
            <span style={{ fontSize: 16, color: "#94a3b8" }}>{"AVG COST CHANGE"}</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#fb7185" }}>
              {avgOverrun}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "18px 24px",
              borderRadius: 16,
              background: "rgba(15,23,42,0.85)",
              border: "1px solid #1e293b",
              minWidth: 220,
            }}
          >
            <span style={{ fontSize: 16, color: "#94a3b8" }}>{"AVG DELAY"}</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#38bdf8" }}>
              {avgDelay}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
