"use client";

import * as React from "react";
import { Save, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api-client";
import type {
  CapitalFlightRecordItem,
  CapitalFlightRecordType,
  MoneyLaunderingSector,
} from "@/types/audit";

const SECTORS: MoneyLaunderingSector[] = [
  "TRADE_MISINVOICING",
  "BANKING_LOOT",
  "CAPACITY_CHARGE_ENERGY",
  "MEGA_PROJECT_PROCUREMENT",
  "HUNDI_CURB_DIGITAL",
];

export function CapitalFlightEditorDialog({
  open,
  onOpenChange,
  recordId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recordId: string | null;
  onSaved: () => void;
}) {
  const isEditing = Boolean(recordId);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [slug, setSlug] = React.useState("");
  const [recordType, setRecordType] = React.useState<CapitalFlightRecordType>("ENTITY_DOSSIER");
  const [displayOrder, setDisplayOrder] = React.useState("1");
  const [titleBn, setTitleBn] = React.useState("");
  const [titleEn, setTitleEn] = React.useState("");
  const [sector, setSector] = React.useState<MoneyLaunderingSector>("TRADE_MISINVOICING");
  const [usdBillion, setUsdBillion] = React.useState("5");
  const [amountRangeLabel, setAmountRangeLabel] = React.useState("");
  const [bdtCrore, setBdtCrore] = React.useState("60000");
  const [destinationCountry, setDestinationCountry] = React.useState("");
  const [sourcePoolBn, setSourcePoolBn] = React.useState("");
  const [channelMechanismBn, setChannelMechanismBn] = React.useState("");
  const [methodologySummary, setMethodologySummary] = React.useState("");
  const [entitiesCsv, setEntitiesCsv] = React.useState("");
  const [sourcesText, setSourcesText] = React.useState("");
  const [linkedSlugsCsv, setLinkedSlugsCsv] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    if (!recordId) {
      setError(null);
      setSlug("");
      setRecordType("ENTITY_DOSSIER");
      setDisplayOrder("1");
      setTitleBn("");
      setTitleEn("");
      setSector("TRADE_MISINVOICING");
      setUsdBillion("5");
      setAmountRangeLabel("");
      setBdtCrore("60000");
      setDestinationCountry("");
      setSourcePoolBn("");
      setChannelMechanismBn("");
      setMethodologySummary("");
      setEntitiesCsv("");
      setSourcesText("");
      setLinkedSlugsCsv("");
      return;
    }

    setLoadingDetail(true);
    setError(null);
    apiClient<CapitalFlightRecordItem>(`/capital-flight/admin/records/${recordId}`)
      .then((rec) => {
        setSlug(rec.slug);
        setRecordType(rec.recordType);
        setDisplayOrder(String(rec.displayOrder ?? 1));
        setTitleBn(rec.titleBn);
        setTitleEn(rec.titleEn);
        setSector(rec.sector);
        setUsdBillion(String(rec.estimatedAmountUsdBillion));
        setAmountRangeLabel(rec.amountRangeLabel || "");
        setBdtCrore(String(rec.estimatedAmountBdtCrore));
        setDestinationCountry(rec.destinationCountry);
        setSourcePoolBn(rec.sourcePoolBn || "");
        setChannelMechanismBn(rec.channelMechanismBn || "");
        setMethodologySummary(rec.methodologySummary);
        setEntitiesCsv((rec.keyEntitiesExposed || []).join(", "));
        setSourcesText((rec.sourcesCitation || []).join("\n"));
        setLinkedSlugsCsv(
          (rec.linkedProjects || []).map((p) => p.slug).join(", "),
        );
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "তথ্য লোড করা যায়নি।",
        );
      })
      .finally(() => setLoadingDetail(false));
  }, [open, recordId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        slug: slug.trim(),
        recordType,
        displayOrder: Number(displayOrder) || 1,
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim(),
        sector,
        estimatedAmountUsdBillion: Number(usdBillion) || 0,
        amountRangeLabel: amountRangeLabel.trim() || undefined,
        estimatedAmountBdtCrore: Number(bdtCrore) || 0,
        destinationCountry: destinationCountry.trim(),
        sourcePoolBn: sourcePoolBn.trim() || undefined,
        channelMechanismBn: channelMechanismBn.trim() || undefined,
        methodologySummary: methodologySummary.trim(),
        keyEntitiesExposed: entitiesCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        sourcesCitation: sourcesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        linkedProjectSlugs: linkedSlugsCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (isEditing && recordId) {
        await apiClient(`/capital-flight/admin/records/${recordId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiClient("/capital-flight/admin/records", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      onSaved();
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "সংরক্ষণ ব্যর্থ হয়েছে।");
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
              ? "অর্থপাচার রেকর্ড সম্পাদনা (Update Capital Flight Record)"
              : "নতুন অর্থপাচার রেকর্ড যোগ করুন"}
          </DialogTitle>
          <DialogDescription>
            খাত, আনুমানিক অর্থের পরিমাণ, গন্তব্য দেশ, মেকানিজম এবং সংশ্লিষ্ট মেগা-প্রকল্প লিংক করুন।
          </DialogDescription>
        </DialogHeader>

        {loadingDetail ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>তথ্য লোড হচ্ছে...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] text-slate-400">Slug *</label>
                <Input
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="s-alam-islami-bank-takeover-trail"
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Record Type</label>
                <select
                  value={recordType}
                  onChange={(e) =>
                    setRecordType(e.target.value as CapitalFlightRecordType)
                  }
                  className="w-full h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs"
                >
                  <option value="ENTITY_DOSSIER">ENTITY_DOSSIER</option>
                  <option value="SECTOR_CHANNEL">SECTOR_CHANNEL</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="space-y-1 col-span-2 sm:col-span-1">
                <label className="text-[11px] text-slate-400">Sector *</label>
                <select
                  value={sector}
                  onChange={(e) =>
                    setSector(e.target.value as MoneyLaunderingSector)
                  }
                  className="w-full h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">USD ($B) *</label>
                <Input
                  type="number"
                  step="0.1"
                  required
                  value={usdBillion}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUsdBillion(val);
                    const n = Number(val);
                    if (Number.isFinite(n)) setBdtCrore(String(Math.round(n * 12000)));
                  }}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">BDT (কোটি ৳)</label>
                <Input
                  type="number"
                  required
                  value={bdtCrore}
                  onChange={(e) => setBdtCrore(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Range Label</label>
                <Input
                  value={amountRangeLabel}
                  onChange={(e) => setAmountRangeLabel(e.target.value)}
                  placeholder="$10B+"
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">গন্তব্য দেশ *</label>
                <Input
                  required
                  value={destinationCountry}
                  onChange={(e) => setDestinationCountry(e.target.value)}
                  placeholder="Singapore, UK"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">উৎস তহবিল</label>
                <Input
                  value={sourcePoolBn}
                  onChange={(e) => setSourcePoolBn(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">চ্যানেল মেকানিজম</label>
                <Input
                  value={channelMechanismBn}
                  onChange={(e) => setChannelMechanismBn(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">
                পাচারের পদ্ধতি ও সারসংক্ষেপ *
              </label>
              <Textarea
                required
                minLength={10}
                value={methodologySummary}
                onChange={(e) => setMethodologySummary(e.target.value)}
                className="min-h-[70px] text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">
                  সংশ্লিষ্ট সত্তা (Comma-separated)
                </label>
                <Input
                  value={entitiesCsv}
                  onChange={(e) => setEntitiesCsv(e.target.value)}
                  placeholder="S. Alam Group, Summit Group"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">
                  সংযুক্ত প্রকল্প Slugs (Comma-separated)
                </label>
                <Input
                  value={linkedSlugsCsv}
                  onChange={(e) => setLinkedSlugsCsv(e.target.value)}
                  placeholder="rooppur-nuclear-power-plant, padma-multipurpose-bridge"
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">
                তথ্যসূত্র (প্রতি লাইনে একটি)
              </label>
              <Textarea
                value={sourcesText}
                onChange={(e) => setSourcesText(e.target.value)}
                className="min-h-[60px] text-xs"
              />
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
                <span>সংরক্ষণ করুন</span>
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

