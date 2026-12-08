"use client";

import * as React from "react";
import { Youtube, PlusCircle, CheckCircle2, PlayCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { apiClient } from "@/lib/api-client";
import { useSocket } from "@/hooks/useSocket";
import { AuditYoutubeVideo } from "@/types/audit";

function extractYoutubeId(url: string): string | null {
  const trimmed = (url || "").trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function YoutubeVideoSection({
  projectId,
  initialVideos = [],
}: {
  projectId: string;
  initialVideos?: AuditYoutubeVideo[];
}) {
  const [videos, setVideos] = React.useState<AuditYoutubeVideo[]>(initialVideos);
  const [youtubeUrl, setYoutubeUrl] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showForm, setShowForm] = React.useState(false);

  const socket = useSocket("/audit-live");
  const previewVideoId = React.useMemo(() => extractYoutubeId(youtubeUrl), [youtubeUrl]);

  React.useEffect(() => {
    if (!socket) return;
    socket.emit("join_project_room", { projectId });

    socket.on("youtube_video_approved", (approvedVideo: AuditYoutubeVideo) => {
      if (approvedVideo.projectId === projectId) {
        setVideos((prev) => {
          if (prev.some((v) => v.id === approvedVideo.id)) return prev;
          return [approvedVideo, ...prev];
        });
      }
    });

    return () => {
      socket.emit("leave_project_room", { projectId });
      socket.off("youtube_video_approved");
    };
  }, [socket, projectId]);

  const handleSuggest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!previewVideoId) {
      setFeedback({
        type: "error",
        text: "সঠিক YouTube লিংক বা ভিডিও ID দিন (youtube.com/watch?v=... অথবা youtu.be/...)",
      });
      return;
    }

    if (title.trim().length < 4) {
      setFeedback({
        type: "error",
        text: "ভিডিওর একটি অর্থবহ শিরোনাম লিখুন (কমপক্ষে ৪ অক্ষর)।",
      });
      return;
    }

    setSubmitting(true);
    try {
      await apiClient(`/audit-reports/${projectId}/youtube-suggestions`, {
        method: "POST",
        body: JSON.stringify({
          youtubeUrl: youtubeUrl.trim(),
          title: title.trim(),
          description: description.trim() || undefined,
        }),
      });

      setFeedback({
        type: "success",
        text: "আপনার YouTube ভিডিও সাজেশন জমা হয়েছে। অ্যাডমিন অনুমোদনের পর এটি সবার জন্য পাবলিকলি প্লে হবে।",
      });
      setYoutubeUrl("");
      setTitle("");
      setDescription("");
      setShowForm(false);
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "ভিডিও সাজেশন জমা দেওয়া যায়নি। লগইন করা আছে কিনা যাচাই করুন।",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4 pt-6 border-t border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Youtube className="w-5 h-5 text-rose-500" />
            অনুমোদিত YouTube ভিডিও প্রমাণ ও ডকুমেন্টারি
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            অ্যাডমিন কর্তৃক অনুমোদিত ভিডিওগুলো এখানে এম্বেডেড প্লেয়ারে দেখা যাচ্ছে; আপনিও নতুন ভিডিও সাজেস্ট করতে পারেন।
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFeedback(null);
          }}
          className="bg-rose-600 hover:bg-rose-500 text-white text-xs h-8 gap-1.5 self-start sm:self-auto"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>YouTube ভিডিও সাজেস্ট করুন</span>
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-950/30 border-emerald-500/30 text-emerald-300"
              : "bg-rose-950/30 border-rose-500/30 text-rose-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSuggest}
          className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200">নতুন YouTube ভিডিও সাজেশন পাঠান</span>
            <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-500/30">
              Pending Admin Approval
            </Badge>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">YouTube ভিডিও লিংক *</label>
            <Input
              type="text"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              className="bg-slate-950 border-slate-800 text-xs text-slate-100"
            />
          </div>

          {previewVideoId && (
            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-950 border border-slate-800/80">
              <img
                src={`https://img.youtube.com/vi/${previewVideoId}/mqdefault.jpg`}
                alt="YouTube Thumbnail Preview"
                className="w-24 h-14 rounded object-cover border border-slate-800"
              />
              <div className="text-xs space-y-0.5">
                <span className="text-emerald-400 font-semibold block">ভ্যালিড YouTube ভিডিও শনাক্ত হয়েছে</span>
                <span className="font-mono text-[11px] text-slate-400">Video ID: {previewVideoId}</span>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-slate-400">ভিডিওর শিরোনাম *</label>
            <Input
              type="text"
              placeholder="যেমন: প্রকল্পের বাজেট বৃদ্ধি ও নির্মাণ অগ্রগতি বিশ্লেষণ"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-slate-950 border-slate-800 text-xs text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">বিস্তারিত বিবরণ / টাইমস্ট্যাম্প (ঐচ্ছিক)</label>
            <Textarea
              placeholder="ভিডিওতে কী তথ্য বা প্রমাণ রয়েছে তা সংক্ষেপে লিখুন..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[70px] bg-slate-950 border-slate-800 text-xs text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowForm(false)}
              className="text-xs h-8 text-slate-400"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-8"
            >
              {submitting ? "জমা হচ্ছে..." : "অনুমোদনের জন্য পাঠান"}
            </Button>
          </div>
        </form>
      )}

      {videos.length === 0 ? (
        <div className="p-6 rounded-xl bg-slate-900/40 border border-slate-800/80 text-center space-y-1">
          <PlayCircle className="w-6 h-6 text-slate-600 mx-auto" />
          <p className="text-xs font-medium text-slate-400">
            এই প্রকল্পের জন্য এখনো কোনো YouTube ভিডিও পাবলিকলি অনুমোদিত হয়নি।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {videos.map((vid) => (
            <div
              key={vid.id}
              className="rounded-xl bg-slate-900/80 border border-slate-800 overflow-hidden flex flex-col justify-between"
            >
              <div className="relative w-full aspect-video bg-slate-950">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${vid.youtubeVideoId}`}
                  title={vid.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
              <div className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    className="text-[10px] text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                  >
                    Verified Embed
                  </Badge>
                  <span className="text-[11px] text-slate-500">
                    সাজেস্ট করেছেন: {vid.submitterName}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-100 leading-snug">{vid.title}</h4>
                {vid.description && (
                  <p className="text-xs text-slate-400 leading-relaxed">{vid.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
