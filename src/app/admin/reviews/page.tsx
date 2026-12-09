"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";
import {
  Star,
  RefreshCw,
  Eye,
  EyeOff,
  Trash2,
  MessageSquareReply,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  X,
  Database,
  Globe,
  Loader2,
  Clock,
  Play,
  Pause,
  LayoutGrid,
  Table as TableIcon,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";

interface GoogleReviewRecord {
  id: number;
  googleReviewId: string;
  placeId: string | null;
  authorName: string;
  authorPhotoUrl: string | null;
  authorProfileUrl: string | null;
  rating: number;
  comment: string | null;
  languageCode: string | null;
  relativeTimeText: string | null;
  publishedAt: string;
  ownerReply: string | null;
  ownerReplyAt: string | null;
  source: string;
  isVisible: boolean;
  fetchedAt: string;
}

interface ConfigStatus {
  modeSetting: string;
  effectiveMode: "MOCK" | "LIVE";
  hasPlaceId: boolean;
  hasApiKey: boolean;
  placeIdMasked: string | null;
  googleReviewUrl: string | null;
  hasCronSecret?: boolean;
}

interface SyncStateInfo {
  autoSyncEnabled: boolean;
  intervalMinutes: number;
  lastSyncedAt: string | null;
  nextRunAt: string | null;
  lastStatus: string;
  lastMessage: string | null;
  totalRuns: number;
}

interface StatsSummary {
  averageRating: number;
  totalCount: number;
  allCount: number;
  mockCount: number;
  liveCount: number;
  hiddenCount: number;
}

export default function AdminGoogleReviewsPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [reviews, setReviews] = useState<GoogleReviewRecord[]>([]);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [syncState, setSyncState] = useState<SyncStateInfo | null>(null);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [savingCron, setSavingCron] = useState(false);
  const [clearingMock, setClearingMock] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "VISIBLE" | "HIDDEN" | "MOCK" | "LIVE">("ALL");
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID");
  const [replyModalReview, setReplyModalReview] = useState<GoogleReviewRecord | null>(null);

  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add Test/Mock Review Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAuthor, setNewAuthor] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [newReply, setNewReply] = useState("");
  const [savingNew, setSavingNew] = useState(false);

  // Inline Owner Reply editor
  const [replyEditingId, setReplyEditingId] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [savingReplyId, setSavingReplyId] = useState<number | null>(null);

  // Toggle visibility / Delete states
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  useOverlayBehavior(showAddModal, () => setShowAddModal(false), "add-review");
  useOverlayBehavior(
    Boolean(replyModalReview),
    () => {
      setReplyModalReview(null);
      setReplyDraft("");
    },
    "reply-review"
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.role) setCurrentUserRole(parsed.role);
      }
    } catch {}

    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d?.user?.role) {
          setCurrentUserRole(d.user.role);
        }
      })
      .catch(() => {});
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/google-reviews?all=true&limit=100", {
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setReviews(data.reviews || []);
        setConfig(data.config || null);
        setSyncState(data.syncState || null);
        setStats(data.stats || null);
      } else {
        setBanner({ type: "error", text: data.error || "Failed to load reviews" });
      }
    } catch {
      setBanner({ type: "error", text: "Network error loading reviews" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUserRole === "ADMIN") {
      fetchReviews();
    }
  }, [currentUserRole, fetchReviews]);

  const handleSync = async () => {
    setSyncing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/google-reviews/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "SYNC", clearMockOnLive: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");

      setBanner({
        type: "success",
        text: data.message || "Google reviews synced successfully.",
      });
      await fetchReviews();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message || "Failed to sync reviews" });
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateSyncSettings = async (patch: {
    autoSyncEnabled?: boolean;
    intervalMinutes?: number;
  }) => {
    setSavingCron(true);
    setBanner(null);
    try {
      const res = await fetch("/api/google-reviews/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "UPDATE_SYNC_SETTINGS",
          ...patch,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update auto-sync settings");

      if (data.syncState) setSyncState(data.syncState);
      setBanner({ type: "success", text: data.message || "Auto-sync schedule updated." });
    } catch (err: any) {
      setBanner({ type: "error", text: err.message || "Error updating auto-sync settings" });
    } finally {
      setSavingCron(false);
    }
  };

  const handleClearMock = async () => {
    if (!confirm("Delete all DEV/MOCK sample reviews from google_reviews table?")) return;
    setClearingMock(true);
    setBanner(null);
    try {
      const res = await fetch("/api/google-reviews/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "CLEAR_MOCK" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to clear mock reviews");

      setBanner({ type: "success", text: data.message });
      await fetchReviews();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message || "Error clearing mock data" });
    } finally {
      setClearingMock(false);
    }
  };

  const handleCreateMock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuthor.trim()) return;
    setSavingNew(true);
    setBanner(null);
    try {
      const res = await fetch("/api/google-reviews/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "CREATE_MOCK",
          authorName: newAuthor.trim(),
          rating: newRating,
          comment: newComment.trim(),
          ownerReply: newReply.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add mock review");

      setShowAddModal(false);
      setNewAuthor("");
      setNewRating(5);
      setNewComment("");
      setNewReply("");
      setBanner({ type: "success", text: "Test review added to google_reviews." });
      await fetchReviews();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message || "Failed to add test review" });
    } finally {
      setSavingNew(false);
    }
  };

  const handleToggleVisible = async (review: GoogleReviewRecord) => {
    setUpdatingId(review.id);
    try {
      const res = await fetch(`/api/google-reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isVisible: !review.isVisible }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update visibility");

      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, isVisible: !r.isVisible } : r))
      );
      await fetchReviews();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveReply = async (reviewId: number) => {
    setSavingReplyId(reviewId);
    try {
      const res = await fetch(`/api/google-reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ownerReply: replyDraft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save reply");

      setReplyEditingId(null);
      setReplyModalReview(null);
      setReplyDraft("");
      setBanner({ type: "success", text: "Owner reply updated." });
      await fetchReviews();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSavingReplyId(null);
    }
  };

  const handleDelete = async (review: GoogleReviewRecord) => {
    if (!confirm(`Delete review by "${review.authorName}"?`)) return;
    setUpdatingId(review.id);
    try {
      const res = await fetch(`/api/google-reviews/${review.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");

      setBanner({ type: "success", text: "Review deleted." });
      await fetchReviews();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  if (currentUserRole === "TECHNICIAN") {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#0F0F13] border border-amber-500/30 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider">
              Restricted Module: Administrator Only
            </div>
            <h2 className="text-2xl font-black text-white">Google Reviews Moderation</h2>
            <p className="text-sm text-zinc-400 max-w-lg mx-auto">
              Only Executive Administrators can sync and moderate public Google Business reviews.
            </p>
          </div>
          <Link
            href="/admin/bookings"
            className="inline-block px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs transition"
          >
            Go to Site Jobs &amp; Dispatch →
          </Link>
        </div>
      </div>
    );
  }

  const filteredReviews = reviews.filter((r) => {
    if (filter === "VISIBLE") return r.isVisible;
    if (filter === "HIDDEN") return !r.isVisible;
    if (filter === "MOCK") return r.source === "MOCK_DEV";
    if (filter === "LIVE") return r.source === "GOOGLE_PLACES";
    return true;
  });

  const isMockMode = config?.effectiveMode !== "LIVE";

  const reviewColumns: Column<GoogleReviewRecord>[] = [
    {
      key: "authorName",
      header: "Customer",
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-3 min-w-[160px]">
          {r.authorPhotoUrl ? (
            <img
              src={r.authorPhotoUrl}
              alt={r.authorName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-white/[0.12] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-zinc-950 font-black text-xs flex items-center justify-center shrink-0">
              {r.authorName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-bold text-white text-xs truncate">{r.authorName}</div>
            <div className="text-[11px] text-zinc-500">
              {r.relativeTimeText ||
                new Date(r.publishedAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      sortable: true,
      align: "center",
      render: (r) => (
        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
          <span className="text-xs font-black text-amber-400">{r.rating}.0</span>
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
        </div>
      ),
    },
    {
      key: "comment",
      header: "Review & Owner Reply",
      render: (r) => (
        <div className="max-w-md space-y-1.5">
          {r.comment ? (
            <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">{r.comment}</p>
          ) : (
            <span className="text-xs text-zinc-500 italic">No written comment</span>
          )}
          {r.ownerReply && (
            <div className="text-[11px] text-amber-300/90 bg-[#08080A]/70 border-l-2 border-amber-400 pl-2 py-0.5 line-clamp-1">
              <strong className="text-amber-400">Reply:</strong> {r.ownerReply}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "source",
      header: "Source",
      sortable: true,
      align: "center",
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
            r.source === "MOCK_DEV"
              ? "bg-amber-500/15 text-amber-300 border border-amber-500/25"
              : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
          }`}
        >
          {r.source === "MOCK_DEV" ? "MOCK" : "GOOGLE"}
        </span>
      ),
    },
    {
      key: "isVisible",
      header: "Visibility",
      sortable: true,
      align: "center",
      render: (r) => (
        <button
          type="button"
          disabled={updatingId === r.id}
          onClick={() => handleToggleVisible(r)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${
            r.isVisible
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20"
              : "bg-[#0F0F13] text-zinc-400 border-white/[0.12] hover:text-white"
          }`}
        >
          {r.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          <span>{r.isVisible ? "Visible" : "Hidden"}</span>
        </button>
      ),
    },
    {
      key: "publishedAt",
      header: "Published",
      sortable: true,
      render: (r) => (
        <span className="text-xs text-zinc-400 whitespace-nowrap">
          {new Date(r.publishedAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setReplyModalReview(r);
              setReplyDraft(r.ownerReply || "");
            }}
            title={r.ownerReply ? "Edit Owner Reply" : "Add Owner Reply"}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 border border-white/[0.12] transition cursor-pointer"
          >
            <MessageSquareReply className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={updatingId === r.id}
            onClick={() => handleDelete(r)}
            title="Delete review"
            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Google Reviews Sync
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                isMockMode
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              }`}
            >
              {isMockMode ? "DEV / MOCK MODE" : "LIVE GOOGLE MODE"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Manage synced reviews stored in MySQL (`google_reviews`). Automatically switches from Mock to Live once Google Business Profile keys are added in `.env`.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Grid / Table View Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-[#0F0F13] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewMode("GRID")}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === "GRID"
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("TABLE")}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === "TABLE"
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
              title="Data Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#0F0F13] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.12] text-xs font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add Test Review</span>
          </button>

          {(stats?.mockCount || 0) > 0 && (
            <button
              type="button"
              onClick={handleClearMock}
              disabled={clearingMock}
              className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 text-xs font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearingMock ? "Clearing..." : "Clear Mock Data"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black flex items-center gap-2 shadow-lg shadow-amber-400/15 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
            <span>
              {syncing
                ? "Syncing..."
                : isMockMode
                ? "Sync Mock Samples"
                : "Sync Live Google Reviews"}
            </span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            banner.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Environment Readiness & Launch Checklist */}
      <div className="rounded-3xl bg-[#101015]/80 border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isMockMode ? (
              <Database className="w-5 h-5 text-amber-400" />
            ) : (
              <Globe className="w-5 h-5 text-emerald-400" />
            )}
            <div>
              <h2 className="text-sm font-bold text-white">
                {isMockMode
                  ? "Dev Mode Active — Zero-Setup Sample Reviews"
                  : "Live Google Places Integration Active"}
              </h2>
              <p className="text-xs text-zinc-400">
                {isMockMode
                  ? "Your business hasn't launched Google Business Profile yet. Test the full review UX right now with sample reviews, then add the 3 keys below to .env when you go live."
                  : `Connected to Place ID (${config?.placeIdMasked}). Sync removes old mock samples automatically.`}
              </p>
            </div>
          </div>

          {config?.googleReviewUrl && (
            <a
              href={config.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-bold hover:bg-emerald-500/20 transition shrink-0"
            >
              <span>Test Google Review Link</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#08080A]/80 border border-white/[0.08] flex items-center justify-between">
            <div>
              <div className="font-mono text-zinc-300 font-semibold">GOOGLE_PLACE_ID</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                {config?.placeIdMasked || "Not configured yet"}
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                config?.hasPlaceId
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-zinc-900 text-zinc-400"
              }`}
            >
              {config?.hasPlaceId ? "Set" : "Pending"}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#08080A]/80 border border-white/[0.08] flex items-center justify-between">
            <div>
              <div className="font-mono text-zinc-300 font-semibold">GOOGLE_PLACES_API_KEY</div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                {config?.hasApiKey ? "Key loaded securely on server" : "Not configured yet"}
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                config?.hasApiKey
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-zinc-900 text-zinc-400"
              }`}
            >
              {config?.hasApiKey ? "Set" : "Pending"}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#08080A]/80 border border-white/[0.08] flex items-center justify-between">
            <div>
              <div className="font-mono text-zinc-300 font-semibold">
                NEXT_PUBLIC_GOOGLE_REVIEW_URL
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Direct &ldquo;Write a Review&rdquo; link for customers
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                config?.googleReviewUrl
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-zinc-900 text-zinc-400"
              }`}
            >
              {config?.googleReviewUrl ? "Set" : "Pending"}
            </span>
          </div>
        </div>
      </div>

      {/* Continuous Background Auto-Sync Cron Controller */}
      <div className="rounded-3xl bg-[#101015]/80 border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 ${
                syncState?.autoSyncEnabled
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  : "bg-zinc-900 border-white/[0.12] text-zinc-400"
              }`}
            >
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white">
                  Automatic Cron Scheduler
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    syncState?.autoSyncEnabled
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      : "bg-zinc-900 text-zinc-400 border-white/[0.12]"
                  }`}
                >
                  {syncState?.autoSyncEnabled && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  {syncState?.autoSyncEnabled ? "AUTO-SYNC ACTIVE" : "STOPPED / PAUSED"}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Once live `.env` keys are added and you click Sync, background cron keeps fetching new Google reviews automatically until you click Stop.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Auto-sync frequency"
              value={syncState?.intervalMinutes || 60}
              disabled={savingCron}
              onChange={(e) =>
                handleUpdateSyncSettings({ intervalMinutes: Number(e.target.value) })
              }
              className="px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.12] text-xs font-semibold text-white focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value={60}>Every 1 Hour (~744/mo • Best Free)</option>
              <option value={120}>Every 2 Hours (~372/mo)</option>
              <option value={360}>Every 6 Hours (~124/mo)</option>
              <option value={720}>Every 12 Hours (~62/mo)</option>
              <option value={1440}>Every 24 Hours (~31/mo)</option>
            </select>

            <button
              type="button"
              disabled={savingCron}
              onClick={() =>
                handleUpdateSyncSettings({
                  autoSyncEnabled: !syncState?.autoSyncEnabled,
                })
              }
              className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition cursor-pointer disabled:opacity-50 border ${
                syncState?.autoSyncEnabled
                  ? "bg-red-500/15 hover:bg-red-500/25 text-red-300 border-red-500/30"
                  : "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 border-emerald-400"
              }`}
            >
              {syncState?.autoSyncEnabled ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Stop Auto-Sync</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Auto-Sync</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
          <div className="p-3 rounded-2xl bg-[#08080A]/80 border border-white/[0.08]">
            <div className="text-[10px] font-semibold text-zinc-500 uppercase">Last Synced</div>
            <div className="text-zinc-200 font-semibold mt-0.5">
              {syncState?.lastSyncedAt
                ? new Date(syncState.lastSyncedAt).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Never"}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#08080A]/80 border border-white/[0.08]">
            <div className="text-[10px] font-semibold text-zinc-500 uppercase">Next Scheduled Run</div>
            <div className="text-zinc-200 font-semibold mt-0.5">
              {syncState?.autoSyncEnabled && syncState?.nextRunAt
                ? new Date(syncState.nextRunAt).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Paused"}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#08080A]/80 border border-white/[0.08]">
            <div className="text-[10px] font-semibold text-zinc-500 uppercase">Total Sync Runs</div>
            <div className="text-zinc-200 font-semibold mt-0.5">{syncState?.totalRuns ?? 0}</div>
          </div>

          <div className="p-3 rounded-2xl bg-[#08080A]/80 border border-white/[0.08]">
            <div className="text-[10px] font-semibold text-zinc-500 uppercase">External Cron API</div>
            <div className="font-mono text-[11px] text-amber-300 truncate mt-0.5">
              /api/cron/sync-google-reviews
            </div>
          </div>
        </div>

        {syncState?.lastMessage && (
          <div className="text-[11px] text-zinc-400 bg-[#08080A]/50 border border-white/[0.08] rounded-xl px-3.5 py-2 flex items-center justify-between gap-2">
            <span>
              <strong className="text-zinc-300">Last Status ({syncState.lastStatus}):</strong>{" "}
              {syncState.lastMessage}
            </span>
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-[#101015]/70 border border-white/[0.08]">
          <div className="text-[11px] text-zinc-400 font-semibold uppercase">Public Rating</div>
          <div className="text-2xl font-black text-amber-400 mt-1 flex items-center gap-1.5">
            <span>{stats?.averageRating ?? "5.0"}</span>
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#101015]/70 border border-white/[0.08]">
          <div className="text-[11px] text-zinc-400 font-semibold uppercase">Visible on Site</div>
          <div className="text-2xl font-black text-white mt-1">{stats?.totalCount ?? 0}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#101015]/70 border border-white/[0.08]">
          <div className="text-[11px] text-zinc-400 font-semibold uppercase">Mock (Dev)</div>
          <div className="text-2xl font-black text-amber-300 mt-1">{stats?.mockCount ?? 0}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#101015]/70 border border-white/[0.08]">
          <div className="text-[11px] text-zinc-400 font-semibold uppercase">Live (Google)</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{stats?.liveCount ?? 0}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#101015]/70 border border-white/[0.08] col-span-2 lg:col-span-1">
          <div className="text-[11px] text-zinc-400 font-semibold uppercase">Hidden</div>
          <div className="text-2xl font-black text-zinc-400 mt-1">{stats?.hiddenCount ?? 0}</div>
        </div>
      </div>

      {viewMode === "GRID" ? (
        <>
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
        {(["ALL", "VISIBLE", "HIDDEN", "MOCK", "LIVE"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border ${
              filter === tab
                ? "bg-amber-400 text-zinc-950 border-amber-400"
                : "bg-[#0F0F13] text-zinc-400 border-white/[0.08] hover:text-white"
            }`}
          >
            {tab === "ALL"
              ? `All (${reviews.length})`
              : tab === "VISIBLE"
              ? `Visible (${reviews.filter((r) => r.isVisible).length})`
              : tab === "HIDDEN"
              ? `Hidden (${reviews.filter((r) => !r.isVisible).length})`
              : tab === "MOCK"
              ? `Mock (${reviews.filter((r) => r.source === "MOCK_DEV").length})`
              : `Live (${reviews.filter((r) => r.source === "GOOGLE_PLACES").length})`}
          </button>
        ))}
      </div>

      {/* Reviews Grid */}
      {loading ? (
        <div className="py-16 flex items-center justify-center text-zinc-400 text-sm gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
          <span>Loading Google Reviews...</span>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="rounded-3xl bg-[#101015]/50 border border-white/[0.08] p-12 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
          <div className="text-base font-bold text-white">No reviews match this filter</div>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Click &ldquo;{isMockMode ? "Sync Mock Samples" : "Sync Live Google Reviews"}&rdquo; above to populate reviews into MySQL.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReviews.map((r) => (
            <div
              key={r.id}
              className={`rounded-2xl p-5 border transition space-y-3.5 ${
                r.isVisible
                  ? "bg-[#101015]/80 border-white/[0.08]"
                  : "bg-[#08080A]/60 border-white/[0.06] opacity-65"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {r.authorPhotoUrl ? (
                    <img
                      src={r.authorPhotoUrl}
                      alt={r.authorName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-white/[0.12] shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-zinc-950 font-black text-sm flex items-center justify-center shrink-0">
                      {r.authorName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-white text-sm truncate">{r.authorName}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= r.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-zinc-700"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        {r.relativeTimeText ||
                          new Date(r.publishedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      r.source === "MOCK_DEV"
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                        : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                    }`}
                  >
                    {r.source === "MOCK_DEV" ? "MOCK" : "GOOGLE"}
                  </span>

                  <button
                    type="button"
                    disabled={updatingId === r.id}
                    onClick={() => handleToggleVisible(r)}
                    title={r.isVisible ? "Hide from website" : "Show on website"}
                    className={`p-1.5 rounded-lg border transition cursor-pointer ${
                      r.isVisible
                        ? "bg-zinc-900 hover:bg-zinc-800 text-emerald-400 border-white/[0.12]"
                        : "bg-[#0F0F13] hover:bg-white/[0.08] text-zinc-400 border-white/[0.08]"
                    }`}
                  >
                    {r.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    disabled={updatingId === r.id}
                    onClick={() => handleDelete(r)}
                    title="Delete review"
                    className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {r.comment ? (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{r.comment}</p>
              ) : (
                <p className="text-xs text-zinc-500 italic">Rating only (no written comment)</p>
              )}

              {/* Owner Reply section */}
              {replyEditingId === r.id ? (
                <div className="p-3 rounded-xl bg-[#08080A] border border-white/[0.08] space-y-2">
                  <textarea
                    rows={2}
                    placeholder="Write official SolarShineX reply..."
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F0F13] border border-white/[0.12] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyEditingId(null);
                        setReplyDraft("");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 text-zinc-300 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingReplyId === r.id}
                      onClick={() => handleSaveReply(r.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-zinc-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {savingReplyId === r.id ? "Saving..." : "Save Reply"}
                    </button>
                  </div>
                </div>
              ) : r.ownerReply ? (
                <div className="p-3 rounded-xl bg-[#08080A]/90 border-l-2 border-amber-400 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-amber-400">Response from SolarShineX</span>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyEditingId(r.id);
                        setReplyDraft(r.ownerReply || "");
                      }}
                      className="text-zinc-400 hover:text-white underline cursor-pointer"
                    >
                      Edit Reply
                    </button>
                  </div>
                  <p className="text-xs text-zinc-300">{r.ownerReply}</p>
                </div>
              ) : (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyEditingId(r.id);
                      setReplyDraft("");
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-amber-400 transition cursor-pointer"
                  >
                    <MessageSquareReply className="w-3.5 h-3.5" />
                    <span>Add Owner Reply</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
        </>
      ) : (
        /* VIEW MODE 2: COMMON DATATABLE VIEW */
        <DataTable
          data={reviews}
          columns={reviewColumns}
          rowKey={(r) => r.id}
          searchPlaceholder="Search reviews by author, comment, or reply..."
          enableExport={true}
          exportFileName="solarshinex-google-reviews.csv"
          defaultPageSize={10}
          isLoading={loading}
          onRefresh={fetchReviews}
          filterTabs={[
            { key: "ALL", label: "All Reviews", count: reviews.length },
            {
              key: "VISIBLE",
              label: "Visible",
              count: reviews.filter((r) => r.isVisible).length,
              predicate: (r) => r.isVisible,
            },
            {
              key: "HIDDEN",
              label: "Hidden",
              count: reviews.filter((r) => !r.isVisible).length,
              predicate: (r) => !r.isVisible,
            },
            {
              key: "MOCK",
              label: "Mock (Dev)",
              count: reviews.filter((r) => r.source === "MOCK_DEV").length,
              predicate: (r) => r.source === "MOCK_DEV",
            },
            {
              key: "LIVE",
              label: "Live Google",
              count: reviews.filter((r) => r.source === "GOOGLE_PLACES").length,
              predicate: (r) => r.source === "GOOGLE_PLACES",
            },
          ]}
        />
      )}

      {/* Add Test / Mock Review Modal */}
      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#0F0F13] border border-white/[0.12] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">Add Dev Test Review</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMock} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="e.g. Sureshbhai Vaghasiya"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Star Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNewRating(n)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          n <= newRating ? "fill-amber-400 text-amber-400" : "text-zinc-700"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Review Comment
                </label>
                <textarea
                  rows={3}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Customer experience with SolarShineX DM water cleaning..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Owner Reply (Optional)
                </label>
                <input
                  type="text"
                  value={newReply}
                  onChange={(e) => setNewReply(e.target.value)}
                  placeholder="Thank you for choosing SolarShineX!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingNew}
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {savingNew ? "Saving..." : "Save Test Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Reply Modal (for Table View) */}
      {replyModalReview && (
        <div
          onClick={() => {
            setReplyModalReview(null);
            setReplyDraft("");
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#0F0F13] border border-white/[0.12] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">
                  Reply to {replyModalReview.authorName}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Leave empty and save to remove existing owner reply.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReplyModalReview(null);
                  setReplyDraft("");
                }}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {replyModalReview.comment && (
              <div className="p-3 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-zinc-300 italic">
                &ldquo;{replyModalReview.comment}&rdquo;
              </div>
            )}

            <textarea
              rows={3}
              placeholder="Write official SolarShineX reply..."
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.12] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReplyModalReview(null);
                  setReplyDraft("");
                }}
                className="px-4 py-2 rounded-xl bg-zinc-900 text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingReplyId === replyModalReview.id}
                onClick={() => handleSaveReply(replyModalReview.id)}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {savingReplyId === replyModalReview.id ? "Saving..." : "Save Reply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
