"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Sliders,
  RefreshCw,
  Check,
  X,
  Youtube,
  Search,
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  ExternalLink,
  LogIn,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectEditorDialog } from "@/components/admin/ProjectEditorDialog";
import { VoteControlsDialog } from "@/components/admin/VoteControlsDialog";
import { CapitalFlightEditorDialog } from "@/components/admin/CapitalFlightEditorDialog";
import {
  apiClient,
  getStoredToken,
  setAuthSession,
  USER_STORAGE_KEY,
} from "@/lib/api-client";
import type {
  AdminAuditProjectItem,
  AuditCategory,
  CapitalFlightRecordItem,
  EvidenceGrade,
  MoneyLaunderingSector,
  YoutubeSuggestionStatus,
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

interface PendingYoutubeItem {
  id: string;
  projectId: string;
  submitterName: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  title: string;
  description?: string | null;
  status: YoutubeSuggestionStatus;
  rejectionReason?: string | null;
  createdAt: string;
  project?: {
    projectNumber: number;
    titleBn: string;
    slug: string;
  };
}

interface SessionUser {
  email: string;
  role?: string;
}

export default function AdminAuditControlPage() {
  const [sessionUser, setSessionUser] = React.useState<SessionUser | null>(null);
  const [hasToken, setHasToken] = React.useState(false);

  // Admin inline login state
  const [loginEmail, setLoginEmail] = React.useState("");
  const [loginPassword, setLoginPassword] = React.useState("");
  const [loginError, setLoginError] = React.useState<string | null>(null);
  const [loggingIn, setLoggingIn] = React.useState(false);

  // Projects list + filters + pagination
  const [projects, setProjects] = React.useState<AdminAuditProjectItem[]>([]);
  const [projTotal, setProjTotal] = React.useState(0);
  const [projPage, setProjPage] = React.useState(1);
  const [projTotalPages, setProjTotalPages] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [grade, setGrade] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ACTIVE" | "DELETED" | "ALL">("ACTIVE");
  const [governanceFilter, setGovernanceFilter] = React.useState<
    "ALL" | "LOCKED_COMMENTS"
  >("ALL");
  const [sortBy, setSortBy] = React.useState("projectNumber");
  const [loadingProjects, setLoadingProjects] = React.useState(false);

  // YouTube moderation queue + filters + pagination
  const [videos, setVideos] = React.useState<PendingYoutubeItem[]>([]);
  const [vidStatus, setVidStatus] = React.useState<YoutubeSuggestionStatus>("PENDING");
  const [vidPage, setVidPage] = React.useState(1);
  const [vidTotal, setVidTotal] = React.useState(0);
  const [vidTotalPages, setVidTotalPages] = React.useState(1);
  const [rejectionReasons, setRejectionReasons] = React.useState<Record<string, string>>({});
  const [loadingVideos, setLoadingVideos] = React.useState(false);

  // Modals
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingProjectId, setEditingProjectId] = React.useState<string | null>(null);
  const [voteModalProject, setVoteModalProject] = React.useState<AdminAuditProjectItem | null>(null);
  const [actionFeedback, setActionFeedback] = React.useState<string | null>(null);

  // Capital flight admin state
  const [cfRecords, setCfRecords] = React.useState<CapitalFlightRecordItem[]>([]);
  const [cfTotal, setCfTotal] = React.useState(0);
  const [cfSearch, setCfSearch] = React.useState("");
  const [cfSector, setCfSector] = React.useState("");
  const [cfLoading, setCfLoading] = React.useState(false);
  const [cfEditorOpen, setCfEditorOpen] = React.useState(false);
  const [editingCfId, setEditingCfId] = React.useState<string | null>(null);

  const syncAuth = React.useCallback(() => {
    const token = getStoredToken();
    setHasToken(Boolean(token));
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(USER_STORAGE_KEY);
        setSessionUser(raw ? JSON.parse(raw) : null);
      } catch {
        setSessionUser(null);
      }
    }
  }, []);

  React.useEffect(() => {
    syncAuth();
    window.addEventListener("infraaudit-auth-changed", syncAuth);
    return () => window.removeEventListener("infraaudit-auth-changed", syncAuth);
  }, [syncAuth]);

  const isAdmin =
    hasToken &&
    (sessionUser?.role === "admin" || sessionUser?.role === "superadmin");

  const fetchProjects = React.useCallback(async () => {
    if (!isAdmin) return;
    setLoadingProjects(true);
    try {
      const qs = new URLSearchParams({
        page: String(projPage),
        limit: "8",
        status: statusFilter,
        sortBy,
      });
      if (search.trim()) qs.set("search", search.trim());
      if (category) qs.set("category", category);
      if (grade) qs.set("grade", grade);
      if (governanceFilter === "LOCKED_COMMENTS") qs.set("commentsState", "LOCKED");

      const res = await apiClient<{
        docs: AdminAuditProjectItem[];
        total: number;
        totalPages: number;
      }>(`/audit-reports/admin/projects?${qs.toString()}`);

      setProjects(res.docs || []);
      setProjTotal(res.total || 0);
      setProjTotalPages(res.totalPages || 1);
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : "প্রকল্প তালিকা লোড করা যায়নি।",
      );
    } finally {
      setLoadingProjects(false);
    }
  }, [isAdmin, projPage, statusFilter, sortBy, search, category, grade, governanceFilter]);

  const fetchVideos = React.useCallback(async () => {
    if (!isAdmin) return;
    setLoadingVideos(true);
    try {
      const qs = new URLSearchParams({
        page: String(vidPage),
        limit: "6",
        status: vidStatus,
      });
      const res = await apiClient<{
        docs: PendingYoutubeItem[];
        total: number;
        totalPages: number;
      }>(`/audit-reports/admin/youtube-suggestions?${qs.toString()}`);

      setVideos(res.docs || []);
      setVidTotal(res.total || 0);
      setVidTotalPages(res.totalPages || 1);
    } catch {
      setVideos([]);
    } finally {
      setLoadingVideos(false);
    }
  }, [isAdmin, vidPage, vidStatus]);

  const fetchCapitalFlight = React.useCallback(async () => {
    if (!isAdmin) return;
    setCfLoading(true);
    try {
      const qs = new URLSearchParams({ limit: "20" });
      if (cfSearch.trim()) qs.set("search", cfSearch.trim());
      if (cfSector) qs.set("sector", cfSector);
      const res = await apiClient<{ docs: CapitalFlightRecordItem[]; total: number }>(
        `/capital-flight/admin/records?${qs.toString()}`,
      );
      setCfRecords(res.docs || []);
      setCfTotal(res.total || 0);
    } catch {
      setCfRecords([]);
    } finally {
      setCfLoading(false);
    }
  }, [isAdmin, cfSearch, cfSector]);

  React.useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  React.useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  React.useEffect(() => {
    fetchCapitalFlight();
  }, [fetchCapitalFlight]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await apiClient<{
        accessToken: string;
        user: SessionUser;
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      setAuthSession(res.accessToken, res.user);
      setLoginPassword("");
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "লগইন ব্যর্থ হয়েছে।");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleReviewYoutube = async (
    videoId: string,
    status: "APPROVED" | "REJECTED",
  ) => {
    await apiClient(`/audit-reports/admin/youtube-suggestions/${videoId}/review`, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        rejectionReason:
          status === "REJECTED"
            ? rejectionReasons[videoId]?.trim() || "অ্যাডমিন মডারেটরে অনুমোদিত নয়"
            : undefined,
      }),
    });
    fetchVideos();
  };

  const handleToggleDelete = async (proj: AdminAuditProjectItem) => {
    if (proj.isDeleted) {
      await apiClient(`/audit-reports/admin/projects/${proj.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isDeleted: false }),
      });
    } else {
      await apiClient(`/audit-reports/admin/projects/${proj.id}`, {
        method: "DELETE",
      });
    }
    fetchProjects();
  };

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
              <h1 className="text-lg font-bold text-slate-100">
                অ্যাডমিন সাইন-ইন প্রয়োজন
              </h1>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              প্রকল্প তৈরি/সম্পাদনা, ভোট নিয়ন্ত্রণ এবং YouTube ভিডিও অনুমোদনের জন্য অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।
              {sessionUser && sessionUser.role !== "admin"
                ? ` (বর্তমান অ্যাকাউন্ট: ${sessionUser.email} — রোল: ${sessionUser.role})`
                : ""}
            </p>
            <form onSubmit={handleAdminLogin} className="space-y-3">
              <Input
                type="email"
                required
                placeholder="Admin Email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="text-xs"
              />
              <Input
                type="password"
                required
                placeholder="Password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="text-xs"
              />
              {loginError && (
                <p className="text-xs text-rose-400">{loginError}</p>
              )}
              <Button
                type="submit"
                disabled={loggingIn}
                className="w-full gap-1.5 text-xs"
              >
                <LogIn className="w-4 h-4" />
                {loggingIn ? "যাচাই হচ্ছে..." : "অ্যাডমিন লগইন"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-6 py-5 space-y-5">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 shrink-0" />
            <span>অডিট গভর্নেন্স ও ডসিয়ার ম্যানেজমেন্ট</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            প্রকল্প তৈরি ও সম্পাদনা, YouTube মডারেশন ও ভিজিট গভর্নেন্স ({projTotal}টি প্রকল্প)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingProjectId(null);
              setEditorOpen(true);
            }}
            className="text-xs gap-1.5 h-8"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>নতুন প্রকল্প</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              fetchProjects();
              fetchVideos();
            }}
            className="text-xs gap-1.5 h-8"
          >
            <RefreshCw
              className={
                loadingProjects || loadingVideos
                  ? "w-3.5 h-3.5 animate-spin"
                  : "w-3.5 h-3.5"
              }
            />
            <span>রিফ্রেশ</span>
          </Button>
        </div>
      </div>

      {actionFeedback && (
        <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
          <span>{actionFeedback}</span>
          <button type="button" onClick={() => setActionFeedback(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Tabs defaultValue="projects" className="w-full space-y-4">
        <TabsList className="w-full grid grid-cols-3 sm:w-auto sm:inline-grid h-auto p-1">
          <TabsTrigger value="projects" className="text-xs py-2">
            প্রকল্প ({projTotal})
          </TabsTrigger>
          <TabsTrigger value="youtube" className="text-xs py-2">
            YouTube ({vidTotal})
          </TabsTrigger>
          <TabsTrigger value="capital-flight" className="text-xs py-2">
            অর্থপাচার ({cfTotal})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PROJECTS CRUD + SEARCH/FILTER/PAGINATION + VOTE CONTROLS */}
        <TabsContent value="projects" className="space-y-4">
          {/* Compact Search & Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 p-3 rounded-xl border border-slate-800 bg-slate-900/60">
            <div className="relative sm:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <Input
                value={search}
                onChange={(e) => {
                  setProjPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="নাম, slug বা প্রকল্প নং..."
                className="pl-8 h-8 text-xs"
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setProjPage(1);
                setCategory(e.target.value);
              }}
              className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs text-slate-200"
            >
              <option value="">সকল ক্যাটাগরি</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={grade}
              onChange={(e) => {
                setProjPage(1);
                setGrade(e.target.value);
              }}
              className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs text-slate-200"
            >
              <option value="">সকল গ্রেড</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setProjPage(1);
                setStatusFilter(e.target.value as "ACTIVE" | "DELETED" | "ALL");
              }}
              className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs text-slate-200"
            >
              <option value="ACTIVE">সক্রিয় (Active)</option>
              <option value="DELETED">আর্কাইভড (Deleted)</option>
              <option value="ALL">সব অবস্থা (All)</option>
            </select>

            <select
              value={`${governanceFilter}|${sortBy}`}
              onChange={(e) => {
                const [gov, sort] = e.target.value.split("|");
                setProjPage(1);
                setGovernanceFilter(gov as "ALL" | "LOCKED_COMMENTS");
                setSortBy(sort);
              }}
              className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs text-slate-200"
            >
              <option value="ALL|projectNumber">ক্রম: প্রকল্প নং ↑</option>
              <option value="ALL|-viewCount">ক্রম: সর্বাধিক পাঠক ↓</option>
              <option value="ALL|-costIncreasePct">ক্রম: ব্যয় বৃদ্ধি ↓</option>
              <option value="ALL|-delayYears">ক্রম: বিলম্ব ↓</option>
              <option value="ALL|-updatedAt">ক্রম: সাম্প্রতিক আপডেট</option>
              <option value="LOCKED_COMMENTS|projectNumber">ফিল্টার: কমেন্ট লকড</option>
            </select>
          </div>

          {loadingProjects ? (
            <div className="py-10 text-center text-xs text-slate-400">
              প্রকল্প তালিকা লোড হচ্ছে...
            </div>
          ) : projects.length === 0 ? (
            <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/40 text-center text-xs text-slate-400">
              ফিল্টারের সাথে মিলে যাওয়া কোনো প্রকল্প পাওয়া যায়নি।
            </div>
          ) : (
            <>
              {/* Mobile (<md): Compact 8-per-page Cards */}
              <div className="md:hidden space-y-2.5">
                {projects.map((p) => (
                  <Card
                    key={p.id}
                    className="bg-slate-900/80 border-slate-800 text-slate-200"
                  >
                    <CardContent className="p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-400">
                          #{p.projectNumber}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge variant="outline" className="text-[10px]">
                            Grade {p.overallGrade}
                          </Badge>
                          {p.isCommentsLocked && (
                            <Badge className="text-[10px] bg-amber-500/20 text-amber-300">
                              Locked
                            </Badge>
                          )}
                          {p.isDeleted && (
                            <Badge variant="destructive" className="text-[10px]">
                              Archived
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-bold text-slate-100 line-clamp-1">
                          {p.titleBn}
                        </h3>
                        <p className="text-[10px] font-mono text-slate-400 truncate">
                          /{p.slug} • {p.category}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono bg-slate-950/70 px-2.5 py-1.5 rounded border border-slate-800/80">
                        <span className="text-slate-300">
                          ৳{Number(p.originalCostBdt).toLocaleString()} → ৳
                          {Number(p.revisedCostBdt).toLocaleString()}
                        </span>
                        <span className="text-emerald-400">
                          {(p.viewCount ?? 0).toLocaleString()} পাঠক
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingProjectId(p.id);
                            setEditorOpen(true);
                          }}
                          className="h-7 text-[11px] gap-1 px-2"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setVoteModalProject(p)}
                          className="h-7 text-[11px] gap-1 px-2"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>Govern</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={p.isDeleted ? "default" : "destructive"}
                          onClick={() => handleToggleDelete(p)}
                          className="h-7 text-[11px] gap-1 px-2"
                        >
                          {p.isDeleted ? (
                            <RotateCcw className="w-3 h-3" />
                          ) : (
                            <Archive className="w-3 h-3" />
                          )}
                          <span>{p.isDeleted ? "Restore" : "Archive"}</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop (>=md): Enterprise Dense Table */}
              <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] text-slate-400 uppercase">
                      <th className="py-3 px-3">#</th>
                      <th className="py-3 px-3">প্রকল্প / Slug</th>
                      <th className="py-3 px-3">গ্রেড ও খাত</th>
                      <th className="py-3 px-3">বাজেট ও বিলম্ব</th>
                      <th className="py-3 px-3">ভিজিট ও গভর্নেন্স</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {projects.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-900/90">
                        <td className="py-3 px-3 font-mono font-bold text-emerald-400">
                          #{p.projectNumber}
                        </td>
                        <td className="py-3 px-3 max-w-xs">
                          <div className="font-semibold text-slate-100 line-clamp-1">
                            {p.titleBn}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                            <span className="truncate">{p.slug}</span>
                            <Link
                              href={`/reports/${p.slug}`}
                              target="_blank"
                              className="text-emerald-400 hover:text-emerald-300"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Badge className="text-[10px]">
                              Grade {p.overallGrade}
                            </Badge>
                            {p.isDeleted && (
                              <Badge variant="destructive" className="text-[10px]">
                                Archived
                              </Badge>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {p.category}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px]">
                          <div className="text-slate-200">
                            ৳{Number(p.originalCostBdt).toLocaleString()} → ৳
                            {Number(p.revisedCostBdt).toLocaleString()} কো.
                          </div>
                          <div className="text-rose-400">
                            {Number(p.costIncreasePct) >= 0 ? "+" : ""}
                            {p.costIncreasePct}% • {p.delayYears}y
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px]">
                          <div className="text-emerald-400 font-bold">
                            {(p.viewCount ?? 0).toLocaleString()} পাঠক
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {p.isFeatured ? "Featured" : "Standard"}
                            {p.isCommentsLocked ? " • Locked" : ""}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingProjectId(p.id);
                                setEditorOpen(true);
                              }}
                              className="h-7 px-2.5 text-[11px] gap-1"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setVoteModalProject(p)}
                              className="h-7 px-2.5 text-[11px] gap-1"
                            >
                              <Sliders className="w-3 h-3" />
                              Govern
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={p.isDeleted ? "default" : "destructive"}
                              onClick={() => handleToggleDelete(p)}
                              className="h-7 px-2.5 text-[11px]"
                            >
                              {p.isDeleted ? "Restore" : "Archive"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {projTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={projPage <= 1}
                onClick={() => setProjPage((p) => Math.max(1, p - 1))}
                className="h-8 text-xs"
              >
                Previous
              </Button>
              <span className="text-xs font-mono text-slate-400">
                Page {projPage} / {projTotalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={projPage >= projTotalPages}
                onClick={() => setProjPage((p) => Math.min(projTotalPages, p + 1))}
                className="h-8 text-xs"
              >
                Next
              </Button>
            </div>
          )}
        </TabsContent>

        {/* TAB 2: YOUTUBE MODERATION QUEUE */}
        <TabsContent value="youtube" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Youtube className="w-5 h-5 text-rose-500" />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                YouTube ভিডিও সাজেশন ({vidTotal})
              </h2>
            </div>

            <div className="flex gap-1.5">
              {(["PENDING", "APPROVED", "REJECTED"] as YoutubeSuggestionStatus[]).map(
                (st) => (
                  <Button
                    key={st}
                    type="button"
                    size="sm"
                    variant={vidStatus === st ? "default" : "outline"}
                    onClick={() => {
                      setVidPage(1);
                      setVidStatus(st);
                    }}
                    className="h-7 text-[11px]"
                  >
                    {st}
                  </Button>
                ),
              )}
            </div>
          </div>

          {loadingVideos ? (
            <div className="py-10 text-center text-xs text-slate-400">
              সাজেশন লোড হচ্ছে...
            </div>
          ) : videos.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">
              {vidStatus} অবস্থায় কোনো YouTube ভিডিও সাজেশন নেই।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {videos.map((vid) => (
                <Card
                  key={vid.id}
                  className="bg-slate-900/90 border-slate-800 text-slate-200 overflow-hidden"
                >
                  <div className="aspect-video w-full bg-slate-950">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${vid.youtubeVideoId}`}
                      title={vid.title}
                      loading="lazy"
                      className="w-full h-full border-0"
                      allowFullScreen
                    />
                  </div>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {vid.status}
                      </Badge>
                      <span className="text-[11px] text-slate-400 truncate">
                        #{vid.project?.projectNumber} {vid.project?.titleBn}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">{vid.title}</h3>
                      {vid.description && (
                        <p className="text-xs text-slate-400 mt-1">{vid.description}</p>
                      )}
                      <span className="text-[11px] text-slate-500 block mt-1">
                        সাজেস্ট: {vid.submitterName}
                      </span>
                    </div>

                    {vid.status === "PENDING" && (
                      <>
                        <Input
                          placeholder="রিজেকশন কারণ (ঐচ্ছিক)"
                          value={rejectionReasons[vid.id] || ""}
                          onChange={(e) =>
                            setRejectionReasons((prev) => ({
                              ...prev,
                              [vid.id]: e.target.value,
                            }))
                          }
                          className="h-7 text-xs"
                        />
                        <div className="flex items-center gap-2 pt-1">
                          <Button
                            size="sm"
                            onClick={() => handleReviewYoutube(vid.id, "APPROVED")}
                            className="flex-1 text-xs h-8 gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReviewYoutube(vid.id, "REJECTED")}
                            className="flex-1 text-xs h-8 gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {vidTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={vidPage <= 1}
                onClick={() => setVidPage((p) => Math.max(1, p - 1))}
                className="h-8 text-xs"
              >
                Previous
              </Button>
              <span className="text-xs font-mono text-slate-400">
                Page {vidPage} / {vidTotalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={vidPage >= vidTotalPages}
                onClick={() => setVidPage((p) => Math.min(vidTotalPages, p + 1))}
                className="h-8 text-xs"
              >
                Next
              </Button>
            </div>
          )}
        </TabsContent>

        {/* TAB 3: CAPITAL FLIGHT CRUD */}
        <TabsContent value="capital-flight" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-slate-800 bg-slate-900/60">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={cfSearch}
                onChange={(e) => setCfSearch(e.target.value)}
                placeholder="অর্থপাচার রেকর্ড বা দেশ খুঁজুন..."
                className="h-8 w-52 text-xs"
              />
              <select
                value={cfSector}
                onChange={(e) => setCfSector(e.target.value)}
                className="h-8 rounded-md border border-slate-800 bg-slate-950 px-2 text-xs text-slate-200"
              >
                <option value="">সকল খাত</option>
                {(
                  [
                    "TRADE_MISINVOICING",
                    "BANKING_LOOT",
                    "CAPACITY_CHARGE_ENERGY",
                    "MEGA_PROJECT_PROCUREMENT",
                    "HUNDI_CURB_DIGITAL",
                  ] as MoneyLaunderingSector[]
                ).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingCfId(null);
                setCfEditorOpen(true);
              }}
              className="h-8 text-xs gap-1 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন অর্থপাচার রেকর্ড</span>
            </Button>
          </div>

          {cfLoading ? (
            <div className="py-8 text-center text-xs text-slate-400">লোড হচ্ছে...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {cfRecords.map((rec) => (
                <Card key={rec.id} className="bg-slate-900/75 border-slate-800">
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {rec.recordType} • {rec.sector}
                      </Badge>
                      <span className="font-mono text-xs font-bold text-rose-400">
                        {rec.amountRangeLabel || `$${rec.estimatedAmountUsdBillion}B`}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-100 line-clamp-1">
                      {rec.titleBn}
                    </h3>
                    <p className="text-[11px] text-slate-400 line-clamp-2">
                      {rec.destinationCountry}
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="text-[11px] font-mono text-emerald-400">
                        Linked Projects: {rec.linkedProjects?.length ?? 0}
                      </span>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingCfId(rec.id);
                            setCfEditorOpen(true);
                          }}
                          className="h-7 text-[11px] px-2.5 gap-1"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={async () => {
                            await apiClient(`/capital-flight/admin/records/${rec.id}`, {
                              method: "DELETE",
                            });
                            fetchCapitalFlight();
                          }}
                          className="h-7 text-[11px] px-2.5"
                        >
                          Archive
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ProjectEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        projectId={editingProjectId}
        onSaved={fetchProjects}
      />

      <VoteControlsDialog
        open={Boolean(voteModalProject)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setVoteModalProject(null);
        }}
        project={voteModalProject}
        onSaved={fetchProjects}
      />

      <CapitalFlightEditorDialog
        open={cfEditorOpen}
        onOpenChange={setCfEditorOpen}
        recordId={editingCfId}
        onSaved={fetchCapitalFlight}
      />
    </main>
  );
}
