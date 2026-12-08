"use client";

import * as React from "react";
import { Eye } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useSocket } from "@/hooks/useSocket";

export function DossierViewCounter({
  projectId,
  initialViews = 0,
}: {
  projectId: string;
  initialViews?: number;
}) {
  const [viewCount, setViewCount] = React.useState<number>(initialViews);
  const socket = useSocket("/audit-live");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const storageKey = `dossier_viewed_${projectId}`;
    if (window.sessionStorage.getItem(storageKey)) return;

    window.sessionStorage.setItem(storageKey, "1");
    apiClient<{ viewCount: number }>(`/audit-reports/${projectId}/view`, {
      method: "POST",
    })
      .then((res) => {
        if (typeof res?.viewCount === "number") {
          setViewCount(res.viewCount);
        }
      })
      .catch(() => {
        // Ignore transient view tracking failures
      });
  }, [projectId]);

  React.useEffect(() => {
    if (!socket) return;
    socket.emit("join_project_room", { projectId });

    const handler = (payload: { viewCount: number }) => {
      if (typeof payload?.viewCount === "number") {
        setViewCount(payload.viewCount);
      }
    };

    socket.on("dossier_views_updated", handler);
    return () => {
      socket.emit("leave_project_room", { projectId });
      socket.off("dossier_views_updated", handler);
    };
  }, [socket, projectId]);

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300 shrink-0">
      <Eye className="w-3.5 h-3.5 text-emerald-400" />
      <span className="font-mono font-bold text-slate-100">
        {viewCount.toLocaleString()}
      </span>
      <span className="text-[11px] text-slate-400 hidden sm:inline">পাঠক</span>
    </div>
  );
}

