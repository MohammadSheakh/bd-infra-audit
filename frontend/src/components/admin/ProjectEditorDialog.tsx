"use client";

import * as React from "react";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api-client";
import type {
  AdminAuditProjectDetail,
  AuditCategory,
  EvidenceGrade,
} from "@/types/audit";

const CATEGORIES: AuditCategory[] = [
  "MEGA_TRANSPORT",
  "ENERGY_POWER",
  "PORT_LOGISTICS",
  "SOCIAL_SAFETY",
  "EDUCATION_HEALTH",
  "GOVERNANCE_LEGAL",
  "SOVEREIGN_MACRO",
];

const GRADES: EvidenceGrade[] = ["A", "B", "C", "D"];

interface DimensionDraft {
  index: number;
  topic: string;
  findings: string;
  grade: EvidenceGrade;
}

interface NarrativeDraft {
  code: string;
  heading: string;
  body: string;
}

interface SourceDraft {
  citation: string;
}

function slugifyEn(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProjectEditorDialog({
  open,
  onOpenChange,
  projectId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string | null;
  onSaved: () => void;
}) {
  const isEditing = Boolean(projectId);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [projectNumber, setProjectNumber] = React.useState("54");
  const [slug, setSlug] = React.useState("");
  const [titleBn, setTitleBn] = React.useState("");
  const [titleEn, setTitleEn] = React.useState("");
  const [category, setCategory] = React.useState<AuditCategory>("MEGA_TRANSPORT");
  const [overallGrade, setOverallGrade] = React.useState<EvidenceGrade>("B");
  const [originalCostBdt, setOriginalCostBdt] = React.useState("0");
  const [revisedCostBdt, setRevisedCostBdt] = React.useState("0");
  const [costIncreasePct, setCostIncreasePct] = React.useState("0");
  const [autoPct, setAutoPct] = React.useState(true);
  const [delayYears, setDelayYears] = React.useState("0");
  const [executiveSummary, setExecutiveSummary] = React.useState("");
  const [brutalVerdict, setBrutalVerdict] = React.useState("");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [isCommentsLocked, setIsCommentsLocked] = React.useState(false);

  const [dimensions, setDimensions] = React.useState<DimensionDraft[]>([]);
  const [narratives, setNarratives] = React.useState<NarrativeDraft[]>([]);
  const [sources, setSources] = React.useState<SourceDraft[]>([]);

  const resetForm = React.useCallback(() => {
    setError(null);
    setProjectNumber("54");
    setSlug("");
    setTitleBn("");
    setTitleEn("");
    setCategory("MEGA_TRANSPORT");
    setOverallGrade("B");
    setOriginalCostBdt("0");
    setRevisedCostBdt("0");
    setCostIncreasePct("0");
    setAutoPct(true);
    setDelayYears("0");
    setExecutiveSummary("");
    setBrutalVerdict("");
    setIsFeatured(false);
    setIsCommentsLocked(false);
    setDimensions([
      { index: 1, topic: "প্রাক্কলন ও ব্যয় বৃদ্ধি", findings: "", grade: "B" },
    ]);
    setNarratives([{ code: "C.1", heading: "", body: "" }]);
    setSources([{ citation: "" }]);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    if (!projectId) {
      resetForm();
      return;
    }

    setLoadingDetail(true);
    setError(null);
    apiClient<AdminAuditProjectDetail>(`/audit-reports/admin/projects/${projectId}`)
      .then((proj) => {
        setProjectNumber(String(proj.projectNumber));
        setSlug(proj.slug);
        setTitleBn(proj.titleBn);
        setTitleEn(proj.titleEn);
        setCategory(proj.category);
        setOverallGrade(proj.overallGrade);
        setOriginalCostBdt(String(proj.originalCostBdt));
        setRevisedCostBdt(String(proj.revisedCostBdt));
        setCostIncreasePct(String(proj.costIncreasePct));
        setAutoPct(false);
        setDelayYears(String(proj.delayYears));
        setExecutiveSummary(proj.executiveSummary);
        setBrutalVerdict(proj.brutalVerdict);
        setIsFeatured(Boolean(proj.isFeatured));
        setIsCommentsLocked(Boolean(proj.isCommentsLocked));
        setDimensions(
          (proj.matrixDimensions || []).map((d) => ({
            index: d.index,
            topic: d.topic,
            findings: d.findings,
            grade: d.grade,
          })),
        );
        setNarratives(
          (proj.narratives || []).map((n) => ({
            code: n.code,
            heading: n.heading,
            body: n.body,
          })),
        );
        setSources(
          (proj.evidenceSources || []).map((s) => ({
            citation: s.citation,
          })),
        );
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "প্রকল্পের তথ্য লোড করা যায়নি।",
        );
      })
      .finally(() => setLoadingDetail(false));
  }, [open, projectId, resetForm]);

  React.useEffect(() => {
    if (!autoPct) return;
    const orig = Number(originalCostBdt);
    const rev = Number(revisedCostBdt);
    if (orig > 0 && Number.isFinite(rev)) {
      setCostIncreasePct((((rev - orig) / orig) * 100).toFixed(2));
    }
  }, [originalCostBdt, revisedCostBdt, autoPct]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const cleanDimensions = dimensions
        .filter((d) => d.topic.trim() && d.findings.trim())
        .map((d, idx) => ({
          index: idx + 1,
          topic: d.topic.trim(),
          findings: d.findings.trim(),
          grade: d.grade,
        }));

      const cleanNarratives = narratives
        .filter((n) => n.code.trim() && n.heading.trim() && n.body.trim())
        .map((n) => ({
          code: n.code.trim(),
          heading: n.heading.trim(),
          body: n.body.trim(),
        }));

      const cleanSources = sources
        .filter((s) => s.citation.trim())
        .map((s) => ({ citation: s.citation.trim() }));

      const payload = {
        projectNumber: Number(projectNumber),
        slug: slug.trim(),
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim(),
        category,
        overallGrade,
        originalCostBdt: Number(originalCostBdt),
        revisedCostBdt: Number(revisedCostBdt),
        costIncreasePct: Number(costIncreasePct),
        delayYears: Number(delayYears),
        executiveSummary: executiveSummary.trim(),
        brutalVerdict: brutalVerdict.trim(),
        isFeatured,
        isCommentsLocked,
        dimensions: cleanDimensions,
        narratives: cleanNarratives,
        evidenceSources: cleanSources,
      };

      if (isEditing && projectId) {
        await apiClient(`/audit-reports/admin/projects/${projectId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiClient("/audit-reports/admin/projects", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      onSaved();
      onOpenChange(false);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "প্রকল্প সংরক্ষণ করা যায়নি।",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? "প্রকল্প ডসিয়ার সম্পাদনা (Update Project)"
              : "নতুন অডিট প্রকল্প যোগ করুন (Create Project)"}
          </DialogTitle>
          <DialogDescription>
            প্রকল্পের মেট্রিক্স, ১৬-পয়েন্ট সূচক, বিশ্লেষণ এবং তথ্যসূত্র সংরক্ষণ করুন।
          </DialogDescription>
        </DialogHeader>

        {loadingDetail ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>ডসিয়ার লোড হচ্ছে...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300">
                {error}
              </div>
            )}

            <Tabs defaultValue="core" className="w-full">
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="core" className="text-xs">
                  মূল তথ্য ও ব্যয়
                </TabsTrigger>
                <TabsTrigger value="dimensions" className="text-xs">
                  সূচক ({dimensions.length})
                </TabsTrigger>
                <TabsTrigger value="narratives" className="text-xs">
                  বিশ্লেষণ ও সূত্র
                </TabsTrigger>
              </TabsList>

              <TabsContent value="core" className="space-y-3 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">প্রকল্প নং *</label>
                    <Input
                      type="number"
                      min={1}
                      required
                      value={projectNumber}
                      onChange={(e) => setProjectNumber(e.target.value)}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] text-slate-400">
                        Slug (URL-friendly) *
                      </label>
                      <button
                        type="button"
                        onClick={() => setSlug(slugifyEn(titleEn))}
                        className="text-[10px] text-emerald-400 hover:underline"
                      >
                        Title থেকে তৈরি করুন
                      </button>
                    </div>
                    <Input
                      required
                      placeholder="padma-multipurpose-bridge"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">বাংলা শিরোনাম *</label>
                    <Input
                      required
                      value={titleBn}
                      onChange={(e) => setTitleBn(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">ইংরেজি শিরোনাম *</label>
                    <Input
                      required
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">ক্যাটাগরি *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as AuditCategory)}
                      className="w-full h-8 rounded-md border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-100"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">সামগ্রিক গ্রেড *</label>
                    <select
                      value={overallGrade}
                      onChange={(e) => setOverallGrade(e.target.value as EvidenceGrade)}
                      className="w-full h-8 rounded-md border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-100"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          Grade {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">মূল ব্যয় (কোটি ৳)</label>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      required
                      value={originalCostBdt}
                      onChange={(e) => {
                        setAutoPct(true);
                        setOriginalCostBdt(e.target.value);
                      }}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">সংশোধিত ব্যয় (কোটি ৳)</label>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      required
                      value={revisedCostBdt}
                      onChange={(e) => {
                        setAutoPct(true);
                        setRevisedCostBdt(e.target.value);
                      }}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">ব্যয় পরিবর্তন (%)</label>
                    <Input
                      type="number"
                      step="0.01"
                      required
                      value={costIncreasePct}
                      onChange={(e) => {
                        setAutoPct(false);
                        setCostIncreasePct(e.target.value);
                      }}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">বিলম্ব (বছর)</label>
                    <Input
                      type="number"
                      step="0.1"
                      min={0}
                      required
                      value={delayYears}
                      onChange={(e) => setDelayYears(e.target.value)}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">
                    PART A: নির্বাহী সারসংক্ষেপ (Executive Summary) *
                  </label>
                  <Textarea
                    required
                    minLength={10}
                    value={executiveSummary}
                    onChange={(e) => setExecutiveSummary(e.target.value)}
                    className="min-h-[80px] text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">
                    PART D: চূড়ান্ত রায় (Brutal Verdict) *
                  </label>
                  <Textarea
                    required
                    minLength={5}
                    value={brutalVerdict}
                    onChange={(e) => setBrutalVerdict(e.target.value)}
                    className="min-h-[70px] text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                    />
                    <span>Featured (হাইলাইট)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isCommentsLocked}
                      onChange={(e) => setIsCommentsLocked(e.target.checked)}
                    />
                    <span>মন্তব্য লকড</span>
                  </label>
                </div>
              </TabsContent>

              <TabsContent value="dimensions" className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    অডিট ম্যাট্রিক্স সূচকসমূহ
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDimensions((prev) => [
                        ...prev,
                        {
                          index: prev.length + 1,
                          topic: "",
                          findings: "",
                          grade: "B",
                        },
                      ])
                    }
                    className="h-7 text-xs gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    নতুন সূচক
                  </Button>
                </div>

                <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
                  {dimensions.map((dim, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-800 bg-slate-900/60 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-emerald-400 font-bold">
                          #{idx + 1}
                        </span>
                        <Input
                          placeholder="সূচকের শিরোনাম (Topic)"
                          value={dim.topic}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDimensions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, topic: val } : item,
                              ),
                            );
                          }}
                          className="h-7 text-xs flex-1"
                        />
                        <select
                          value={dim.grade}
                          onChange={(e) => {
                            const val = e.target.value as EvidenceGrade;
                            setDimensions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, grade: val } : item,
                              ),
                            );
                          }}
                          className="h-7 rounded border border-slate-800 bg-slate-950 px-2 text-xs"
                        >
                          {GRADES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setDimensions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="h-7 w-7 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                      <Textarea
                        placeholder="পর্যবেক্ষণ (Findings)"
                        value={dim.findings}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDimensions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, findings: val } : item,
                            ),
                          );
                        }}
                        className="min-h-[55px] text-xs"
                      />
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="narratives" className="space-y-4 pt-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">
                      বিশ্লেষণ অনুচ্ছেদ (Narratives C.1–C.5)
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setNarratives((prev) => [
                          ...prev,
                          { code: `C.${prev.length + 1}`, heading: "", body: "" },
                        ])
                      }
                      className="h-7 text-xs gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      অনুচ্ছেদ
                    </Button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {narratives.map((nar, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/60 space-y-2"
                      >
                        <div className="flex gap-2">
                          <Input
                            placeholder="C.1"
                            value={nar.code}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNarratives((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, code: val } : x)),
                              );
                            }}
                            className="h-7 text-xs w-16 font-mono"
                          />
                          <Input
                            placeholder="Heading"
                            value={nar.heading}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNarratives((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, heading: val } : x,
                                ),
                              );
                            }}
                            className="h-7 text-xs flex-1"
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              setNarratives((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="h-7 w-7 text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <Textarea
                          placeholder="বিস্তারিত বিবরণ..."
                          value={nar.body}
                          onChange={(e) => {
                            const val = e.target.value;
                            setNarratives((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, body: val } : x)),
                            );
                          }}
                          className="min-h-[55px] text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">
                      তথ্যসূত্র (Sources & Citations)
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setSources((prev) => [...prev, { citation: "" }])
                      }
                      className="h-7 text-xs gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      তথ্যসূত্র
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                    {sources.map((src, idx) => (
                      <div key={idx} className="flex gap-2">
                        <Input
                          placeholder="যেমন: IMED Project Completion Report (2023)"
                          value={src.citation}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSources((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { citation: val } : x,
                              ),
                            );
                          }}
                          className="h-7 text-xs flex-1"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setSources((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="h-7 w-7 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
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
                <span>{saving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

