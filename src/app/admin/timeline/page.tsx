"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";
import {
  Clock,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  Loader2,
  LayoutGrid,
  Table as TableIcon,
  ArrowUp,
  ArrowDown,
  Video,
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";
import type { TimelineMediaItem } from "@/lib/timelineMedia";

interface TimelineMilestoneRecord {
  id: number;
  year: string;
  title: string;
  description: string | null;
  media: TimelineMediaItem[];
  displayOrder: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminTimelinePage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [milestones, setMilestones] = useState<TimelineMilestoneRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID");
  const [filter, setFilter] = useState<"ALL" | "VISIBLE" | "HIDDEN">("ALL");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TimelineMilestoneRecord | null>(null);
  const [year, setYear] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isVisible, setIsVisible] = useState(true);
  const [media, setMedia] = useState<TimelineMediaItem[]>([]);
  const [newlyUploadedUrls, setNewlyUploadedUrls] = useState<string[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [saving, setSaving] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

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

  const fetchMilestones = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/timeline?all=true", { credentials: "include" });
      const data = await res.json();
      if (res.ok && data.success) {
        setMilestones(data.milestones || []);
      } else {
        setBanner({ type: "error", text: data.error || "Failed to load timeline" });
      }
    } catch {
      setBanner({ type: "error", text: "Network error loading timeline" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUserRole === "ADMIN") {
      fetchMilestones();
    }
  }, [currentUserRole, fetchMilestones]);

  const openCreateModal = () => {
    const nextOrder =
      milestones.reduce((max, m) => Math.max(max, m.displayOrder || 0), 0) + 1;
    setEditingItem(null);
    setYear(String(new Date().getFullYear()));
    setTitle("");
    setDescription("");
    setDisplayOrder(nextOrder);
    setIsVisible(true);
    setMedia([]);
    setNewlyUploadedUrls([]);
    setModalOpen(true);
  };

  const openEditModal = (item: TimelineMilestoneRecord) => {
    setEditingItem(item);
    setYear(item.year);
    setTitle(item.title);
    setDescription(item.description || "");
    setDisplayOrder(item.displayOrder);
    setIsVisible(item.isVisible);
    setMedia(item.media || []);
    setNewlyUploadedUrls([]);
    setModalOpen(true);
  };

  const handleCancelModal = async () => {
    // Delete any unsaved uploads created during this canceled modal session
    for (const url of newlyUploadedUrls) {
      const target = media.find((m) => m.url === url);
      if (target) {
        await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            publicId: target.publicId,
            url: target.url,
            resourceType: target.resourceType,
          }),
        }).catch(() => {});
      }
    }
    setModalOpen(false);
    setEditingItem(null);
    setNewlyUploadedUrls([]);
  };

  useOverlayBehavior(modalOpen, () => {
    void handleCancelModal();
  }, "timeline-milestone");

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingMedia(true);
    setBanner(null);
    try {
      const uploaded: TimelineMediaItem[] = [];
      const newUrls: string[] = [];

      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "solarshinex/timeline");

        const res = await fetch("/api/upload", {
          method: "POST",
          credentials: "include",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || `Upload failed for ${file.name}`);
        }

        uploaded.push({
          url: data.url,
          publicId: data.publicId,
          resourceType: data.resourceType === "video" ? "video" : "image",
        });
        newUrls.push(data.url);
      }

      setMedia((prev) => [...prev, ...uploaded]);
      setNewlyUploadedUrls((prev) => [...prev, ...newUrls]);
    } catch (err: any) {
      setBanner({ type: "error", text: err.message || "Media upload failed" });
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleRemoveMediaItem = async (idx: number) => {
    const target = media[idx];
    if (!target) return;

    // If this media was just uploaded and never saved yet, delete from Cloudinary immediately
    if (newlyUploadedUrls.includes(target.url)) {
      await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          publicId: target.publicId,
          url: target.url,
          resourceType: target.resourceType,
        }),
      }).catch(() => {});
      setNewlyUploadedUrls((prev) => prev.filter((u) => u !== target.url));
    }

    setMedia((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!year.trim() || !title.trim()) return;

    setSaving(true);
    setBanner(null);
    try {
      const payload = {
        year: year.trim(),
        title: title.trim(),
        description: description.trim(),
        displayOrder: Number(displayOrder) || 0,
        isVisible,
        media,
      };

      const res = await fetch(
        editingItem ? `/api/timeline/${editingItem.id}` : "/api/timeline",
        {
          method: editingItem ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save milestone");

      setModalOpen(false);
      setEditingItem(null);
      setNewlyUploadedUrls([]);
      setBanner({
        type: "success",
        text: editingItem
          ? "Timeline milestone updated."
          : "New milestone added to Company Timeline.",
      });
      await fetchMilestones();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message || "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    setBanner(null);
    try {
      const res = await fetch("/api/timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "SEED_SAMPLES" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add starter milestones");

      setBanner({ type: "success", text: data.message });
      await fetchMilestones();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleVisible = async (item: TimelineMilestoneRecord) => {
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/timeline/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isVisible: !item.isVisible }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to toggle visibility");
      await fetchMilestones();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStepOrder = async (item: TimelineMilestoneRecord, delta: number) => {
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/timeline/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ displayOrder: Math.max(0, item.displayOrder + delta) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to update order");
      }
      await fetchMilestones();
    } catch (err: any) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (item: TimelineMilestoneRecord) => {
    if (
      !confirm(
        `Delete milestone "${item.year} — ${item.title}"? Uploaded Cloudinary media will also be removed.`
      )
    ) {
      return;
    }
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/timeline/${item.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete milestone");

      setBanner({ type: "success", text: "Milestone and attached media deleted." });
      await fetchMilestones();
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
            <h2 className="text-2xl font-black text-white">Company Timeline Management</h2>
            <p className="text-sm text-zinc-400 max-w-lg mx-auto">
              Only Executive Administrators can manage About Us journey milestones.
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

  const filteredMilestones = milestones.filter((m) => {
    if (filter === "VISIBLE") return m.isVisible;
    if (filter === "HIDDEN") return !m.isVisible;
    return true;
  });

  const columns: Column<TimelineMilestoneRecord>[] = [
    {
      key: "displayOrder",
      header: "Order",
      sortable: true,
      align: "center",
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={updatingId === r.id || r.displayOrder <= 0}
            onClick={() => handleStepOrder(r, -1)}
            className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 disabled:opacity-40 cursor-pointer"
            title="Move Earlier"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <span className="font-mono text-xs font-bold text-amber-400 w-6 text-center">
            #{r.displayOrder}
          </span>
          <button
            type="button"
            disabled={updatingId === r.id}
            onClick={() => handleStepOrder(r, 1)}
            className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 disabled:opacity-40 cursor-pointer"
            title="Move Later"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
        </div>
      ),
    },
    {
      key: "year",
      header: "Year / Era",
      sortable: true,
      render: (r) => (
        <span className="px-2.5 py-1 rounded-full bg-amber-400/10 text-amber-300 border border-amber-400/25 font-mono text-xs font-bold">
          {r.year}
        </span>
      ),
    },
    {
      key: "title",
      header: "Milestone",
      sortable: true,
      render: (r) => (
        <div className="max-w-md">
          <div className="font-bold text-white text-xs">{r.title}</div>
          {r.description && (
            <div className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5">
              {r.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "media",
      header: "Media",
      align: "center",
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
          <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
          <span>{r.media.length}</span>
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
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
              : "bg-[#0F0F13] text-zinc-400 border-white/[0.12]"
          }`}
        >
          {r.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          <span>{r.isVisible ? "Visible" : "Hidden"}</span>
        </button>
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
            onClick={() => openEditModal(r)}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 border border-white/[0.12] transition cursor-pointer"
            title="Edit Milestone"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={updatingId === r.id}
            onClick={() => handleDelete(r)}
            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition cursor-pointer"
            title="Delete Milestone"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              About Journey Timeline
            </h1>
            <Link
              href="/about#journey"
              target="_blank"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0F0F13] hover:bg-white/[0.08] border border-white/[0.12] text-[11px] font-semibold text-amber-300 transition"
            >
              <span>Preview on /about</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Manage company milestones, field photos, and videos stored in `timeline_milestones`. Displayed on `/about` when visible.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Grid / Table Toggle */}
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

          {milestones.length === 0 && !loading && (
            <button
              type="button"
              onClick={handleSeedSamples}
              disabled={seeding}
              className="px-4 py-2.5 rounded-xl bg-[#0F0F13] hover:bg-white/[0.08] text-amber-300 border border-amber-400/30 text-xs font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{seeding ? "Adding..." : "Seed 4 Starter Milestones"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black flex items-center gap-2 shadow-lg shadow-amber-400/15 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Milestone</span>
          </button>
        </div>
      </div>

      {/* Banner */}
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
          <button type="button" onClick={() => setBanner(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content: Grid vs DataTable */}
      {viewMode === "GRID" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "VISIBLE", "HIDDEN"] as const).map((tab) => (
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
                  ? `All (${milestones.length})`
                  : tab === "VISIBLE"
                  ? `Visible (${milestones.filter((m) => m.isVisible).length})`
                  : `Hidden (${milestones.filter((m) => !m.isVisible).length})`}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center text-zinc-400 text-sm gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
              <span>Loading Timeline...</span>
            </div>
          ) : filteredMilestones.length === 0 ? (
            <div className="rounded-3xl bg-[#101015]/50 border border-white/[0.08] p-12 text-center space-y-3">
              <Clock className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="text-base font-bold text-white">No milestones yet</div>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Click &ldquo;Add Milestone&rdquo; or &ldquo;Seed 4 Starter Milestones&rdquo; above. While empty, the Journey Timeline section stays hidden on `/about`.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredMilestones.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-3xl border p-5 sm:p-6 space-y-4 transition ${
                    item.isVisible
                      ? "bg-[#101015]/80 border-white/[0.08]"
                      : "bg-[#08080A]/60 border-white/[0.06] opacity-65"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 font-mono text-xs font-bold">
                          {item.year}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-500">
                          Order #{item.displayOrder}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-white">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={updatingId === item.id || item.displayOrder <= 0}
                        onClick={() => handleStepOrder(item, -1)}
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/[0.12] disabled:opacity-40 cursor-pointer"
                        title="Move Earlier"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleStepOrder(item, 1)}
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/[0.12] disabled:opacity-40 cursor-pointer"
                        title="Move Later"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleToggleVisible(item)}
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          item.isVisible
                            ? "bg-zinc-900 hover:bg-zinc-800 text-emerald-400 border-white/[0.12]"
                            : "bg-[#0F0F13] hover:bg-white/[0.08] text-zinc-400 border-white/[0.08]"
                        }`}
                        title={item.isVisible ? "Hide on /about" : "Show on /about"}
                      >
                        {item.isVisible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 border border-white/[0.12] cursor-pointer"
                        title="Edit Milestone"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 cursor-pointer"
                        title="Delete Milestone"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {item.description}
                    </p>
                  )}

                  {item.media.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                      {item.media.map((m, idx) => (
                        <div
                          key={idx}
                          className="relative h-24 rounded-xl overflow-hidden bg-[#08080A] border border-white/[0.08]"
                        >
                          {m.resourceType === "video" ? (
                            <video
                              src={m.url}
                              muted
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={m.url}
                              alt={`${item.title} media ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          )}
                          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-bold uppercase text-white flex items-center gap-1">
                            {m.resourceType === "video" ? (
                              <>
                                <Video className="w-2.5 h-2.5 text-amber-400" />
                                <span>Video</span>
                              </>
                            ) : (
                              <>
                                <ImageIcon className="w-2.5 h-2.5 text-emerald-400" />
                                <span>Photo</span>
                              </>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <DataTable
          data={milestones}
          columns={columns}
          rowKey={(m) => m.id}
          searchPlaceholder="Search milestones by year, title, or description..."
          enableExport={true}
          exportFileName="solarshinex-timeline.csv"
          defaultPageSize={10}
          isLoading={loading}
          onRefresh={fetchMilestones}
          filterTabs={[
            { key: "ALL", label: "All Milestones", count: milestones.length },
            {
              key: "VISIBLE",
              label: "Visible",
              count: milestones.filter((m) => m.isVisible).length,
              predicate: (m) => m.isVisible,
            },
            {
              key: "HIDDEN",
              label: "Hidden",
              count: milestones.filter((m) => !m.isVisible).length,
              predicate: (m) => !m.isVisible,
            },
          ]}
        />
      )}

      {/* Create / Edit Milestone Modal */}
      {modalOpen && (
        <div
          onClick={handleCancelModal}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-3xl bg-[#0F0F13] border border-white/[0.12] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">
                {editingItem ? "Edit Timeline Milestone" : "Add Timeline Milestone"}
              </h3>
              <button
                type="button"
                onClick={handleCancelModal}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMilestone} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Year / Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="e.g. 2025 or Q1 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Milestone Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Launched Commercial RO+DI Cleaning Fleet"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this milestone cleanly..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => setIsVisible(e.target.checked)}
                    className="w-4 h-4 accent-amber-400 rounded"
                  />
                  <span className="text-xs font-semibold text-zinc-200">
                    Show publicly on /about
                  </span>
                </label>
              </div>

              {/* Multi-Media Uploader */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-300">
                    Milestone Photos / Videos (Cloudinary)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/[0.12] text-xs font-bold text-amber-300 cursor-pointer transition">
                    {uploadingMedia ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photos / Videos</span>
                      </>
                    )}
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/mp4,video/webm,video/quicktime"
                      disabled={uploadingMedia}
                      onChange={handleMediaUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {media.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {media.map((m, idx) => (
                      <div
                        key={idx}
                        className="relative h-24 rounded-xl overflow-hidden bg-[#08080A] border border-white/[0.08] group"
                      >
                        {m.resourceType === "video" ? (
                          <video
                            src={m.url}
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={m.url}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemoveMediaItem(idx)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-red-500/90 hover:bg-red-500 text-white shadow cursor-pointer"
                          title="Remove media"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handleCancelModal}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingMedia}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingItem ? "Save Changes" : "Create Milestone"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
