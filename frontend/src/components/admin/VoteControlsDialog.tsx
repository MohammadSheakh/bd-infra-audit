"use client";

import * as React from "react";
import { Save, Loader2, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api-client";
import type { AdminAuditProjectItem } from "@/types/audit";

export function VoteControlsDialog({
  open,
  onOpenChange,
  project,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: AdminAuditProjectItem | null;
  onSaved: () => void;
}) {
  const [viewCount, setViewCount] = React.useState("0");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [isLocked, setIsLocked] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!project) return;
    setViewCount(String(project.viewCount ?? 0));
    setIsFeatured(Boolean(project.isFeatured));
    setIsLocked(Boolean(project.isCommentsLocked));
    setError(null);
  }, [project]);

  if (!project) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiClient(`/audit-reports/${project.id}/admin-governance`, {
        method: "PATCH",
        body: JSON.stringify({
          viewCount: Math.max(0, Number(viewCount) || 0),
          isFeatured,
          isCommentsLocked: isLocked,
        }),
      });
      onSaved();
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "আপডেট ব্যর্থ হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>ডসিয়ার ভিজিট ও গভর্নেন্স কন্ট্রোল</DialogTitle>
          <DialogDescription>
            #{project.projectNumber} — {project.titleBn}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>মোট ভিজিট / পাঠক সংখ্যা (View Count)</span>
            </label>
            <Input
              type="number"
              min={0}
              value={viewCount}
              onChange={(e) => setViewCount(e.target.value)}
              className="h-8 text-xs font-mono"
            />
          </div>

          <div className="space-y-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>হাইলাইট / Featured হিসেবে দেখান</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isLocked}
                onChange={(e) => setIsLocked(e.target.checked)}
              />
              <span>আলোচনা থ্রেড লক করুন (Lock comments)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              বাতিল
            </Button>
            <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>প্রয়োগ করুন</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
