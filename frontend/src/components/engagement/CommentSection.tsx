"use client";

import * as React from "react";
import { MessageSquare, Send, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { apiClient } from "@/lib/api-client";
import { useSocket } from "@/hooks/useSocket";
import type { AuditComment, CommentCategory } from "@/types/audit";

const CATEGORY_LABELS: Record<CommentCategory, string> = {
  TECHNICAL_ENGINEERING: "প্রকৌশলগত ও কারিগরি",
  FINANCIAL_AUDIT: "আর্থিক ও ব্যয় অডিট",
  ENVIRONMENT_CLIMATE: "পরিবেশ ও জলবায়ু",
  GOVERNANCE_POLITICAL: "সুশাসন ও নীতিগত",
};

export function CommentSection({
  projectId,
  initialComments = [],
  isCommentsLocked = false,
}: {
  projectId: string;
  initialComments?: AuditComment[];
  isCommentsLocked?: boolean;
}) {
  const [comments, setComments] =
    React.useState<AuditComment[]>(initialComments);
  const [category, setCategory] =
    React.useState<CommentCategory>("FINANCIAL_AUDIT");
  const [content, setContent] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState<
    CommentCategory | "ALL"
  >("ALL");
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const socket = useSocket("/audit-live");

  React.useEffect(() => {
    if (!socket) return;
    socket.emit("join_project_room", { projectId });

    const handler = (comment: AuditComment) => {
      setComments((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        return [comment, ...prev];
      });
    };

    socket.on("new_categorized_comment", handler);
    return () => {
      socket.emit("leave_project_room", { projectId });
      socket.off("new_categorized_comment", handler);
    };
  }, [socket, projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (content.trim().length < 3) {
      setFeedback("মন্তব্য কমপক্ষে ৩ অক্ষরের হতে হবে।");
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiClient<AuditComment>(
        `/audit-reports/${projectId}/comments`,
        {
          method: "POST",
          body: JSON.stringify({
            category,
            content: content.trim(),
          }),
        },
      );
      setComments((prev) =>
        prev.some((c) => c.id === created.id) ? prev : [created, ...prev],
      );
      setContent("");
    } catch (err: unknown) {
      setFeedback(
        err instanceof Error
          ? err.message
          : "মন্তব্য জমা দিতে সাইন ইন করুন।",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filtered =
    activeFilter === "ALL"
      ? comments
      : comments.filter((c) => c.category === activeFilter);

  return (
    <section className="space-y-4 pt-6 border-t border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-emerald-400" />
          নাগরিক পর্যালোচনা ও শ্রেণিবদ্ধ মন্তব্য ({comments.length})
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={activeFilter === "ALL" ? "default" : "outline"}
            onClick={() => setActiveFilter("ALL")}
            className="h-7 text-[11px]"
          >
            সব
          </Button>
          {(Object.keys(CATEGORY_LABELS) as CommentCategory[]).map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={activeFilter === cat ? "default" : "outline"}
              onClick={() => setActiveFilter(cat)}
              className="h-7 text-[11px]"
            >
              {CATEGORY_LABELS[cat]}
            </Button>
          ))}
        </div>
      </div>

      {isCommentsLocked ? (
        <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
          <Lock className="w-4 h-4" />
          <span>অডিটর গভর্নেন্স দ্বারা এই আলোচনার থ্রেড বর্তমানে লক করা হয়েছে।</span>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3"
        >
          <div className="flex flex-wrap gap-2 items-center">
            <label className="text-xs text-slate-400">বিভাগ:</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CommentCategory)}
              className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {(Object.keys(CATEGORY_LABELS) as CommentCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="তথ্যসূত্রসহ আপনার প্রকৌশলগত, আর্থিক বা সুশাসন সংক্রান্ত মন্তব্য লিখুন..."
            className="min-h-[80px] text-xs"
          />
          {feedback && <p className="text-xs text-rose-400">{feedback}</p>}
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="gap-1.5 text-xs"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? "পাঠানো হচ্ছে..." : "মন্তব্য পোস্ট করুন"}
            </Button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-4">
          এই বিভাগে এখনো কোনো নাগরিক মন্তব্য নেই।
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    {c.userName}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {c.userRole}
                  </Badge>
                </div>
                <Badge className="text-[10px]">
                  {CATEGORY_LABELS[c.category] || c.category}
                </Badge>
              </div>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                {c.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

