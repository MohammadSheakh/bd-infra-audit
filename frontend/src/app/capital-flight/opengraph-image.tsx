import { ImageResponse } from "next/og";
import { fetchCapitalFlightDashboard } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const alt = "Bangladesh’s Lost Billions (~$234B) — Capital Flight Audit (2009–2024)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CapitalFlightOpenGraphImage() {
  const data = await fetchCapitalFlightDashboard();
  const usd = data?.summary?.totalEstimatedUsdBillion ?? 234;
  const channels = data?.summary?.sectorChannelCount ?? 5;
  const dossiers = data?.summary?.entityDossierCount ?? 4;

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
          background: "linear-gradient(135deg, #020617 0%, #1e1b4b 50%, #4c0519 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(244,63,94,0.45)",
              background: "rgba(244,63,94,0.18)",
              color: "#fda4af",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {"BANGLADESH’S LOST BILLIONS • 2009–2024"}
          </div>
          <div style={{ display: "flex", color: "#cbd5e1", fontSize: 20 }}>
            {"bd.sheakh.qzz.io/capital-flight"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 800, lineHeight: 1.15, color: "#f8fafc" }}>
            {`~$${usd}B Illicit Capital Flight Audit`}
          </div>
          <div style={{ display: "flex", fontSize: 25, color: "#cbd5e1", lineHeight: 1.4 }}>
            {"Trade Misinvoicing • Banking Looting • Capacity Charges • Procurement Kickbacks • Hundi Flows"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 20 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 24px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.88)",
              border: "1px solid #334155",
              minWidth: 240,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"ESTIMATED OUTFLOW"}</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#fb7185" }}>{`~$${usd}B`}</span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 24px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.88)",
              border: "1px solid #334155",
              minWidth: 220,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"STRUCTURAL CHANNELS"}</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#fbbf24" }}>{`${channels} Sectors`}</span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "16px 24px",
              borderRadius: 14,
              background: "rgba(15,23,42,0.88)",
              border: "1px solid #334155",
              minWidth: 220,
            }}
          >
            <span style={{ fontSize: 15, color: "#94a3b8" }}>{"MONEY TRAIL CASES"}</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#34d399" }}>{`${dossiers} Dossiers`}</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}

