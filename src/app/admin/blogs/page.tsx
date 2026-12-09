"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";
import {
  Newspaper,
  Plus,
  Search,
  Filter,
  Eye,
  Heart,
  Edit,
  Trash2,
  ExternalLink,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  Tag,
  ArrowRight,
  TrendingUp,
  Lock,
} from "lucide-react";

interface BlogPostItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  seoTitle?: string;
  seoDescription?: string;
  tags?: string;
  thumbnailUrl: string;
  summary?: string;
  readTime: string;
  authorName: string;
  views: number;
  likes: number;
  status: "PUBLISHED" | "DRAFT" | "ARCHIVED";
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export default function AdminBlogsPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [blogs, setBlogs] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Check role
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.role) setCurrentUserRole(parsed.role);
      }
    } catch {}
  }, []);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [deleteModalBlog, setDeleteModalBlog] = useState<BlogPostItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useOverlayBehavior(
    Boolean(deleteModalBlog),
    () => {
      if (!deleting) setDeleteModalBlog(null);
    },
    "delete-blog"
  );

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/blogs?status=ALL&limit=100");
      const data = await res.json();
      if (data.success && Array.isArray(data.blogs)) {
        setBlogs(data.blogs);
      }
    } catch (err) {
      console.error("Failed to fetch blogs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  // Quick toggle status between PUBLISHED and DRAFT
  const handleToggleStatus = async (blog: BlogPostItem) => {
    setTogglingId(blog.id);
    const newStatus = blog.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await fetch(`/api/blogs/${blog.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setBlogs((prev) =>
          prev.map((b) => (b.id === blog.id ? { ...b, status: newStatus } : b))
        );
      } else {
        alert(data.error || "Failed to update blog status");
      }
    } catch (err) {
      alert("Error toggling blog status");
    } finally {
      setTogglingId(null);
    }
  };

  // Delete blog
  const handleDeleteConfirm = async () => {
    if (!deleteModalBlog) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/blogs/${deleteModalBlog.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setBlogs((prev) => prev.filter((b) => b.id !== deleteModalBlog.id));
        setDeleteModalBlog(null);
      } else {
        alert(data.error || "Failed to delete blog post");
      }
    } catch (err) {
      alert("Error deleting blog post");
    } finally {
      setDeleting(false);
    }
  };

  // Compute metrics
  const totalPosts = blogs.length;
  const publishedCount = blogs.filter((b) => b.status === "PUBLISHED").length;
  const draftCount = blogs.filter((b) => b.status === "DRAFT").length;
  const totalViews = blogs.reduce((acc, b) => acc + (b.views || 0), 0);
  const totalLikes = blogs.reduce((acc, b) => acc + (b.likes || 0), 0);

  // Extract unique categories
  const categories = ["All", ...Array.from(new Set(blogs.map((b) => b.category).filter(Boolean)))];

  // Filtered list
  const filteredBlogs = blogs.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.category.toLowerCase().includes(search.toLowerCase()) ||
      (b.tags && b.tags.toLowerCase().includes(search.toLowerCase())) ||
      (b.summary && b.summary.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory = selectedCategory === "All" || b.category === selectedCategory;
    const matchesStatus = selectedStatus === "ALL" || b.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  if (currentUserRole === "TECHNICIAN") {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#0F0F13] border border-red-500/30 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(239,68,68,0.2)]">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20 uppercase tracking-wider">
              <span>Restricted Module: 403 Forbidden</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Administrator Access Required</h2>
            <p className="text-sm text-zinc-400 max-w-lg mx-auto">
              Your account is signed in as a <span className="text-cyan-400 font-bold">Field Technician (Staff)</span>.
              Publication CMS management and editorial controls are strictly restricted to Executive Administrators.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/admin/bookings"
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs shadow-md transition"
            >
              Go to Site Jobs &amp; Dispatch →
            </Link>
            <Link
              href="/admin"
              className="px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-xs border border-white/[0.12] transition"
            >
              Operations Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <span>Solar Engineering Blog &amp; CMS</span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                Cloudinary Sync
              </span>
            </h1>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Write, manage, and publish educational articles, solar plant case studies, and maintenance guides.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/blogs"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition hover:border-white/[0.18]"
          >
            <span>Live Blog Portal</span>
            <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
          </Link>

          <Link
            href="/admin/blogs/create"
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs flex items-center gap-2 transition shadow-[0_0_20px_rgba(245,158,11,0.25)] active:scale-95"
          >
            <Plus className="w-4 h-4 text-zinc-950" />
            <span>Create Blog Post</span>
          </Link>
        </div>
      </div>

      {/* 2. Top Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08]">
          <div className="text-[11px] font-medium text-zinc-400">Total Articles</div>
          <div className="text-xl font-black text-white mt-1">{totalPosts}</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">In database</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08]">
          <div className="text-[11px] font-medium text-emerald-400">Published Live</div>
          <div className="text-xl font-black text-emerald-400 mt-1">{publishedCount}</div>
          <div className="text-[10px] text-emerald-500/80 mt-0.5">Visible to public</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08]">
          <div className="text-[11px] font-medium text-amber-400">Drafts</div>
          <div className="text-xl font-black text-amber-400 mt-1">{draftCount}</div>
          <div className="text-[10px] text-amber-500/80 mt-0.5">Unpublished</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08]">
          <div className="text-[11px] font-medium text-sky-400 flex items-center gap-1">
            <Eye className="w-3 h-3 text-sky-400" />
            <span>Total Reads</span>
          </div>
          <div className="text-xl font-black text-sky-400 mt-1">{totalViews}</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Article views</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08] col-span-2 sm:col-span-1">
          <div className="text-[11px] font-medium text-rose-400 flex items-center gap-1">
            <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
            <span>Community Likes</span>
          </div>
          <div className="text-xl font-black text-rose-400 mt-1">{totalLikes}</div>
          <div className="text-[10px] text-zinc-500 mt-0.5">User interactions</div>
        </div>
      </div>

      {/* 3. Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles by title, category, tags, or summary..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-zinc-300 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Categories" : c}
              </option>
            ))}
          </select>

          {/* Status Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSelectedStatus("ALL")}
              className={`px-3 py-1 rounded-lg transition ${
                selectedStatus === "ALL"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus("PUBLISHED")}
              className={`px-3 py-1 rounded-lg transition ${
                selectedStatus === "PUBLISHED"
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "text-zinc-400 hover:text-emerald-400"
              }`}
            >
              Published
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus("DRAFT")}
              className={`px-3 py-1 rounded-lg transition ${
                selectedStatus === "DRAFT"
                  ? "bg-amber-500/20 text-amber-400"
                  : "text-zinc-400 hover:text-amber-400"
              }`}
            >
              Drafts
            </button>
          </div>
        </div>
      </div>

      {/* 4. Blog Posts DataTable */}
      <div className="rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-zinc-400 space-y-3">
            <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin mx-auto" />
            <p>Loading SolarShineX Articles...</p>
          </div>
        ) : filteredBlogs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-zinc-900/80 border border-white/[0.11] flex items-center justify-center text-zinc-400 mx-auto">
              <Newspaper className="w-6 h-6 text-zinc-400" />
            </div>
            <div className="text-sm font-bold text-white">No Blog Posts Found</div>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              {search || selectedCategory !== "All" || selectedStatus !== "ALL"
                ? "No articles matched your search or filter criteria."
                : "No blog posts published yet. Create your first engineering article now."}
            </p>
            <Link
              href="/admin/blogs/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs transition mt-2"
            >
              <Plus className="w-4 h-4" />
              <span>Write First Article</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#08080A]/60 text-zinc-400 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">Article</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Performance</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Published Date</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredBlogs.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.06] transition group">
                    {/* Article Thumbnail & Title */}
                    <td className="py-2.5 px-3 min-w-[240px]">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-12 h-10 rounded-lg overflow-hidden bg-[#08080A] border border-white/[0.08] shrink-0">
                          {b.thumbnailUrl ? (
                            <img
                              src={b.thumbnailUrl}
                              alt={b.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-600">
                              <FileText className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/blogs/${b.slug}`}
                            target="_blank"
                            className="font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1 text-xs"
                            title={b.title}
                          >
                            {b.title}
                          </Link>
                          <div className="text-[10px] font-mono text-zinc-500 truncate mt-0.5 flex items-center gap-1.5">
                            <span>/blogs/{b.slug}</span>
                            <span className="text-zinc-700">•</span>
                            <span className="text-zinc-400">{b.readTime}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-400/10 text-amber-300 border border-amber-400/20">
                        {b.category}
                      </span>
                    </td>

                    {/* Performance Views & Likes */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5 text-[11px]">
                        <span className="flex items-center gap-1 text-sky-400" title="Views">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{b.views || 0}</span>
                        </span>
                        <span className="flex items-center gap-1 text-rose-400" title="Likes">
                          <Heart className="w-3.5 h-3.5 fill-rose-400/20" />
                          <span>{b.likes || 0}</span>
                        </span>
                      </div>
                    </td>

                    {/* Status Toggle Badge */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(b)}
                        disabled={togglingId === b.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                          b.status === "PUBLISHED"
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                            : "bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25"
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            b.status === "PUBLISHED" ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                          }`}
                        />
                        <span>{b.status}</span>
                      </button>
                    </td>

                    {/* Published Date */}
                    <td className="py-2.5 px-3 whitespace-nowrap text-zinc-400 text-[11px]">
                      {new Date(b.publishedAt || b.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    {/* Action Buttons */}
                    <td className="py-2.5 px-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/blogs/${b.slug}`}
                          target="_blank"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] transition"
                          title="View Live Article"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                        </Link>

                        <Link
                          href={`/admin/blogs/edit/${b.id}`}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] transition"
                          title="Edit Article"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => setDeleteModalBlog(b)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-white/[0.08] transition"
                          title="Delete Article"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Delete Confirmation Modal */}
      {deleteModalBlog && (
        <div
          onClick={() => {
            if (!deleting) setDeleteModalBlog(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0F0F13] border border-white/[0.08] p-6 space-y-4 shadow-2xl"
          >
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-base font-bold text-white">Delete Blog Post</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Are you sure you want to delete <span className="text-white font-semibold">"{deleteModalBlog.title}"</span>? This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalBlog(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition flex items-center gap-1.5"
              >
                {deleting ? (
                  <>
                    <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Post</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
