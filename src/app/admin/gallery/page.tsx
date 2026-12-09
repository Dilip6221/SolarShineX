"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";
import {
  Images,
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
  ExternalLink,
  LayoutGrid,
  Table as TableIcon,
  Video,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";

interface GalleryRecord {
  id: number;
  badge: string;
  mediaUrl: string;
  publicId: string | null;
  resourceType: "image" | "video";
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UploadedDraft {
  mediaUrl: string;
  publicId?: string;
  resourceType: "image" | "video";
}

const QUICK_BADGES = [
  "Pure Water Wash",
  "Residential Roof",
  "Commercial & Factory",
  "Solar AMC",
  "Field Video",
];

export default function AdminGalleryPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [items, setItems] = useState<GalleryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID");
  const [filter, setFilter] = useState<"ALL" | "VISIBLE" | "HIDDEN">("ALL");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal state: Upload + Badge + Visible ONLY
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryRecord | null>(null);
  const [badge, setBadge] = useState("Pure Water Wash");
  const [isVisible, setIsVisible] = useState(true);
  const [draftFiles, setDraftFiles] = useState<UploadedDraft[]>([]);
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

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/gallery?all=true", { credentials: "include" });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items || []);
      } else {
        setBanner({ type: "error", text: data.error || "Failed to load gallery" });
      }
    } catch {
      setBanner({ type: "error", text: "Network error loading gallery" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUserRole === "ADMIN") {
      fetchGallery();
    }
  }, [currentUserRole, fetchGallery]);

  const cleanupCloudinaryUrl = async (
    url: string,
    publicId?: string,
    resourceType?: string
  ) => {
    if (!url.includes("cloudinary.com") && !publicId) return;
    try {
      await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          url,
          publicId,
          resourceType: resourceType === "video" ? "video" : "image",
        }),
      });
    } catch {}
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setBadge("Pure Water Wash");
    setIsVisible(true);
    setDraftFiles([]);
    setNewlyUploadedUrls([]);
    setModalOpen(true);
  };

  const openEditModal = (item: GalleryRecord) => {
    setEditingItem(item);
    setBadge(item.badge || "Pure Water Wash");
    setIsVisible(item.isVisible);
    setDraftFiles([
      {
        mediaUrl: item.mediaUrl,
        publicId: item.publicId || undefined,
        resourceType: item.resourceType,
      },
    ]);
    setNewlyUploadedUrls([]);
    setModalOpen(true);
  };

  const closeModalAndCleanup = async () => {
    if (newlyUploadedUrls.length > 0) {
      for (const url of newlyUploadedUrls) {
        const match = draftFiles.find((d) => d.mediaUrl === url);
        await cleanupCloudinaryUrl(url, match?.publicId, match?.resourceType);
      }
    }
    setModalOpen(false);
    setEditingItem(null);
    setDraftFiles([]);
    setNewlyUploadedUrls([]);
  };

  useOverlayBehavior(modalOpen, () => {
    void closeModalAndCleanup();
  }, "gallery-modal");

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingMedia(true);
    setBanner(null);

    try {
      const uploadedList: UploadedDraft[] = [];
      const newUrls: string[] = [];
      const fileArray = editingItem ? [files[0]] : Array.from(files);

      for (const file of fileArray) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "solarshinex/gallery");

        const res = await fetch("/api/upload", {
          method: "POST",
          credentials: "include",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data?.url) {
          throw new Error(data?.error || `Failed to upload ${file.name}`);
        }

        const resourceType: "image" | "video" =
          data.resourceType === "video" || file.type.startsWith("video/")
            ? "video"
            : "image";

        uploadedList.push({
          mediaUrl: data.url,
          publicId: data.publicId,
          resourceType,
        });
        newUrls.push(data.url);
      }

      if (editingItem) {
        setDraftFiles(uploadedList);
      } else {
        setDraftFiles((prev) => [...prev, ...uploadedList]);
      }
      setNewlyUploadedUrls((prev) => [...prev, ...newUrls]);

      if (
        uploadedList.length > 0 &&
        uploadedList.every((u) => u.resourceType === "video")
      ) {
        setBadge("Field Video");
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Upload failed. Check Cloudinary config.";
      setBanner({ type: "error", text: message });
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleRemoveDraft = async (idx: number) => {
    const target = draftFiles[idx];
    if (!target) return;
    if (newlyUploadedUrls.includes(target.mediaUrl)) {
      await cleanupCloudinaryUrl(
        target.mediaUrl,
        target.publicId,
        target.resourceType
      );
      setNewlyUploadedUrls((prev) => prev.filter((u) => u !== target.mediaUrl));
    }
    setDraftFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftFiles.length === 0) {
      setBanner({
        type: "error",
        text: "Please upload at least one photo or video to Cloudinary.",
      });
      return;
    }

    const cleanBadge = badge.trim() || "SolarShineX";
    setSaving(true);
    setBanner(null);

    try {
      if (editingItem) {
        const chosen = draftFiles[0];
        const res = await fetch(`/api/gallery/${editingItem.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            badge: cleanBadge,
            mediaUrl: chosen.mediaUrl,
            publicId: chosen.publicId || null,
            resourceType: chosen.resourceType,
            isVisible,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Failed to update item");
        }
        setItems((prev) =>
          prev.map((it) => (it.id === editingItem.id ? data.item : it))
        );
        setBanner({ type: "success", text: "Gallery media updated!" });
      } else if (draftFiles.length === 1) {
        const chosen = draftFiles[0];
        const res = await fetch("/api/gallery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            badge: cleanBadge,
            mediaUrl: chosen.mediaUrl,
            publicId: chosen.publicId || null,
            resourceType: chosen.resourceType,
            isVisible,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Failed to save item");
        }
        setItems((prev) => [data.item, ...prev]);
        setBanner({
          type: "success",
          text: "Uploaded to Cloudinary & published on /gallery!",
        });
      } else {
        const batchPayload = draftFiles.map((d) => ({
          badge: cleanBadge,
          mediaUrl: d.mediaUrl,
          publicId: d.publicId || null,
          resourceType: d.resourceType,
          isVisible,
        }));
        const res = await fetch("/api/gallery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ items: batchPayload }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Batch upload failed");
        }
        setItems((prev) => [...(data.items || []).reverse(), ...prev]);
        setBanner({
          type: "success",
          text: `${data.items?.length || draftFiles.length} items uploaded to Cloudinary & published on /gallery!`,
        });
      }

      setNewlyUploadedUrls([]);
      setModalOpen(false);
      setEditingItem(null);
      setDraftFiles([]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save gallery item";
      setBanner({ type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (item: GalleryRecord) => {
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/gallery/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isVisible: !item.isVisible }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems((prev) => prev.map((x) => (x.id === item.id ? data.item : x)));
      }
    } catch {
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (item: GalleryRecord) => {
    if (!window.confirm(`Delete this media item from DB & Cloudinary?`)) return;
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/gallery/${item.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
        setBanner({
          type: "success",
          text: "Removed cleanly from DB & Cloudinary.",
        });
      } else {
        setBanner({ type: "error", text: data.error || "Failed to delete item" });
      }
    } catch {
      setBanner({ type: "error", text: "Network error deleting item" });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    setBanner(null);
    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "SEED_SAMPLES" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items || []);
        setBanner({ type: "success", text: "8 starter showcase items loaded!" });
      } else {
        setBanner({ type: "error", text: data.error || "Could not seed samples" });
      }
    } catch {
      setBanner({ type: "error", text: "Error seeding showcase items" });
    } finally {
      setSeeding(false);
    }
  };

  if (currentUserRole !== "ADMIN") {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-white">Restricted Access</h2>
        <p className="text-xs text-zinc-400">
          Field Gallery media management is restricted to Administrators only.
        </p>
      </div>
    );
  }

  const filteredItems = items.filter((item) => {
    if (filter === "VISIBLE") return item.isVisible;
    if (filter === "HIDDEN") return !item.isVisible;
    return true;
  });

  const columns: Column<GalleryRecord>[] = [
    {
      key: "mediaUrl",
      header: "Media",
      render: (item) => (
        <div className="w-16 h-11 rounded-lg overflow-hidden bg-black border border-white/10 shrink-0">
          {item.resourceType === "video" ? (
            <div className="w-full h-full flex items-center justify-center bg-[#0F0F13] text-amber-400">
              <Video className="w-4 h-4" />
            </div>
          ) : (
            <img
              src={item.mediaUrl}
              alt={item.badge}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      ),
    },
    {
      key: "badge",
      header: "Badge",
      render: (item) => (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-400/10 text-amber-300 border border-amber-400/25">
          {item.badge}
        </span>
      ),
    },
    {
      key: "resourceType",
      header: "Type",
      render: (item) => (
        <span className="font-mono text-[11px] uppercase text-zinc-400 font-bold">
          {item.resourceType}
        </span>
      ),
    },
    {
      key: "isVisible",
      header: "Status",
      render: (item) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
            item.isVisible
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
              : "bg-zinc-900 text-zinc-400 border-white/[0.12]"
          }`}
        >
          {item.isVisible ? "Live" : "Hidden"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleToggleVisible(item)}
            disabled={updatingId === item.id}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            title={item.isVisible ? "Hide" : "Show"}
          >
            {item.isVisible ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => openEditModal(item)}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-amber-400/20 text-amber-300 cursor-pointer"
            title="Edit"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(item)}
            disabled={updatingId === item.id}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-500/20 text-red-400 cursor-pointer"
            title="Delete"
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-300 border border-amber-400/25 text-[10px] font-bold uppercase tracking-wider mb-1.5">
            <Images className="w-3 h-3" />
            <span>Cloudinary + MySQL Gallery CMS</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Field Gallery Manager
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Upload photos &amp; videos with a simple badge — instantly published on{" "}
            <Link
              href="/gallery"
              target="_blank"
              className="text-amber-400 hover:underline inline-flex items-center gap-1"
            >
              <span>/gallery</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          {items.length === 0 && !loading && (
            <button
              type="button"
              onClick={handleSeedSamples}
              disabled={seeding}
              className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-xs font-bold text-amber-300 flex items-center gap-2 transition cursor-pointer"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Seed 8 Starter Items</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="btn-luxury-primary px-5 py-2.5 text-xs tracking-wider"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Upload Media</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
            banner.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          <span className="flex items-center gap-2 font-semibold">
            {banner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 hover:bg-white/10 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Visibility Filter */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0D0D11] border border-white/[0.08] w-fit">
        {(["ALL", "VISIBLE", "HIDDEN"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              filter === tab
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {tab === "ALL"
              ? `All (${items.length})`
              : tab === "VISIBLE"
              ? `Live (${items.filter((i) => i.isVisible).length})`
              : `Hidden (${items.filter((i) => !i.isVisible).length})`}
          </button>
        ))}
      </div>

      {/* Compact Media Wall */}
      {loading ? (
        <div className="py-16 text-center text-xs text-zinc-400 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          <span>Loading Gallery items...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl bg-[#0D0D11] border border-white/[0.08] p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mx-auto">
            <Images className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white">No Gallery Items Found</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Upload photos/videos to Cloudinary and tag them with a clean badge.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-luxury-primary px-5 py-2.5 text-xs"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Upload Photo / Video</span>
          </button>
        </div>
      ) : viewMode === "TABLE" ? (
        <DataTable
          data={filteredItems}
          columns={columns}
          searchFilter={(row, q) =>
            `${row.badge} ${row.resourceType}`.toLowerCase().includes(q.toLowerCase())
          }
          searchPlaceholder="Search gallery by badge..."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`group relative rounded-2xl overflow-hidden bg-black border transition ${
                item.isVisible
                  ? "border-white/[0.1] hover:border-amber-400/45"
                  : "border-white/[0.04] opacity-55"
              }`}
            >
              <div className="relative aspect-[16/10] bg-black">
                {item.resourceType === "video" ? (
                  <video
                    src={item.mediaUrl}
                    controls
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={item.mediaUrl}
                    alt={item.badge}
                    className="w-full h-full object-cover"
                  />
                )}

                <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-black/75 backdrop-blur-md text-amber-300 border border-white/15">
                  {item.badge}
                </span>

                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(item)}
                    disabled={updatingId === item.id}
                    className="p-1.5 rounded-full bg-black/75 hover:bg-white/20 text-white border border-white/15 backdrop-blur-md cursor-pointer"
                    title={item.isVisible ? "Hide" : "Show"}
                  >
                    {item.isVisible ? (
                      <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-full bg-black/75 hover:bg-amber-400/30 text-amber-300 border border-white/15 backdrop-blur-md cursor-pointer"
                    title="Edit Badge / Media"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    disabled={updatingId === item.id}
                    className="p-1.5 rounded-full bg-black/75 hover:bg-red-500/35 text-red-400 border border-white/15 backdrop-blur-md cursor-pointer"
                    title="Delete from DB & Cloudinary"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Minimal Upload Modal */}
      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) void closeModalAndCleanup();
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
        >
          <div className="w-full max-w-xl rounded-3xl bg-[#121217] border border-white/[0.1] shadow-2xl p-6 sm:p-7 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="text-lg font-black text-white">
                  {editingItem ? "Edit Gallery Badge / Media" : "Upload to Gallery"}
                </h2>
                <p className="text-xs text-zinc-400">
                  Uploads directly to Cloudinary (`solarshinex/gallery`) &amp; saves cleanly.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModalAndCleanup}
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  {editingItem
                    ? "Replace Photo / Video"
                    : "Upload Photos / Videos (Multiple Allowed) *"}
                </label>

                <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-400/35 hover:border-amber-400/70 bg-black/40 p-5 cursor-pointer transition text-center">
                  {uploadingMedia ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                      <span className="text-xs font-bold text-amber-300">
                        Uploading to Cloudinary...
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-amber-400" />
                      <span className="text-xs font-bold text-white">
                        Select JPG, PNG, WebP or MP4{" "}
                        {!editingItem && "(Select multiple at once)"}
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple={!editingItem}
                    disabled={uploadingMedia}
                    onChange={handleUploadFiles}
                    className="hidden"
                  />
                </label>

                {draftFiles.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                    {draftFiles.map((d, idx) => (
                      <div
                        key={`${d.mediaUrl}-${idx}`}
                        className="relative rounded-xl overflow-hidden bg-black border border-white/15 aspect-[16/10]"
                      >
                        {d.resourceType === "video" ? (
                          <video
                            src={d.mediaUrl}
                            muted
                            controls
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={d.mediaUrl}
                            alt={`Upload ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveDraft(idx)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-500/90 hover:bg-red-500 text-white shadow cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Badge Label
                </label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. Pure Water Wash"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/[0.12] text-sm text-white focus:border-amber-400 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {QUICK_BADGES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBadge(b)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                        badge === b
                          ? "bg-amber-400 text-zinc-950 border-amber-300"
                          : "bg-white/[0.04] text-zinc-300 border-white/10 hover:border-white/25"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="rounded accent-amber-400"
                />
                <span>Visible on public /gallery page</span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={closeModalAndCleanup}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingMedia || draftFiles.length === 0}
                  className="btn-luxury-primary px-6 py-2.5 text-xs tracking-wider"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Saving...</span>
                    </>
                  ) : editingItem ? (
                    <span>Save Changes</span>
                  ) : draftFiles.length > 1 ? (
                    <span>Publish All {draftFiles.length} Items</span>
                  ) : (
                    <span>Publish to Gallery</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
