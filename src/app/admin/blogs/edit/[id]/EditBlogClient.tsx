"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Sparkles,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Code,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  ExternalLink,
  Lock,
} from "lucide-react";

export default function EditBlogClient({ id }: { id: string }) {
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Form State
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Maintenance Guide");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [tags, setTags] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [content, setContent] = useState("");
  const [readTime, setReadTime] = useState("");
  const [authorName, setAuthorName] = useState("SolarShineX Studio");
  const [authorRole, setAuthorRole] = useState("Solar Diagnostic Engineer");
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");
  const [articleImages, setArticleImages] = useState<string[]>([]);

  // UI State
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
  const [uploadingInlineImage, setUploadingInlineImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const popularCategories = [
    "Maintenance Guide",
    "Solar Economics & Loss",
    "Pure Water Science",
    "Commercial & Factory",
    "Annual Solar AMC",
    "Seasonal Solar Care",
  ];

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

  useEffect(() => {
    if (!id) return;
    const fetchBlog = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/blogs/${id}`);
        const data = await res.json();
        if (data.success && data.blog) {
          const b = data.blog;
          setTitle(b.title || "");
          setSlug(b.slug || "");
          setCategory(b.category || "Maintenance Guide");
          setSeoTitle(b.seoTitle || "");
          setSeoDescription(b.seoDescription || "");
          setTags(b.tags || "");
          setThumbnailUrl(b.thumbnailUrl || "");
          setContent(b.content || "");
          setReadTime(b.readTime || "");
          setAuthorName(b.authorName || "SolarShineX Studio");
          setAuthorRole(b.authorRole || "Solar Diagnostic Engineer");
          setStatus(b.status || "PUBLISHED");

          // Extract existing Cloudinary images in content
          if (b.content) {
            const matches = b.content.match(/https?:\/\/res\.cloudinary\.com\/[^\s"'<>()]+/g);
            if (matches) setArticleImages(Array.from(new Set(matches)));
          }
        } else {
          setErrorMessage(data.error || "Blog post not found");
        }
      } catch (err) {
        setErrorMessage("Failed to load blog post details");
      } finally {
        setLoading(false);
      }
    };

    fetchBlog();
  }, [id]);

  // Cloudinary Upload Handler (Project: "solarshinex")
  const uploadToCloudinary = async (file: File, folder: string = "solarshinex/blogs"): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to upload image to Cloudinary");
    }

    return data.url;
  };

  const handleThumbnailChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingThumbnail(true);
    setErrorMessage("");
    try {
      if (thumbnailUrl && thumbnailUrl.includes("cloudinary.com")) {
        await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: thumbnailUrl }),
        });
      }

      const url = await uploadToCloudinary(file, "solarshinex/thumbnails");
      setThumbnailUrl(url);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to upload thumbnail");
    } finally {
      setUploadingThumbnail(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveThumbnail = async () => {
    if (!thumbnailUrl) return;

    if (thumbnailUrl.includes("cloudinary.com")) {
      try {
        await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: thumbnailUrl }),
        });
      } catch (err) {
        console.error("Failed to delete thumbnail from Cloudinary", err);
      }
    }

    setThumbnailUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingInlineImage(true);
    try {
      const url = await uploadToCloudinary(file, "solarshinex/content");
      setArticleImages((prev) => [...prev, url]);
      insertTextAtCursor(`\n<img src="${url}" alt="Solar Installation Diagram" class="rounded-2xl my-6 w-full object-cover border border-white/[0.08] shadow-xl" />\n`);
    } catch (err: any) {
      alert("Failed to upload inline image: " + err.message);
    } finally {
      setUploadingInlineImage(false);
      if (inlineImageInputRef.current) inlineImageInputRef.current.value = "";
    }
  };

  const handleDeleteInlineImage = async (imgUrl: string) => {
    if (!window.confirm("Are you sure you want to delete this image from Cloudinary?")) return;

    try {
      await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imgUrl }),
      });

      setArticleImages((prev) => prev.filter((u) => u !== imgUrl));

      setContent((prev) => {
        const escaped = imgUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return prev.replace(new RegExp(`\\n?<img[^>]*src=["']${escaped}["'][^>]*>\\n?`, "gi"), "");
      });
    } catch (err) {
      alert("Failed to delete image from Cloudinary");
    }
  };

  const insertTextAtCursor = (prefix: string, suffix: string = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);

    const before = textarea.value.substring(0, start);
    const after = textarea.value.substring(end);

    const newText = before + prefix + (selectedText || "Sample Text") + suffix + after;
    setContent(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + (selectedText ? selectedText.length : "Sample Text".length)
      );
    }, 50);
  };

  const handleSubmit = async (submitStatus: "PUBLISHED" | "DRAFT") => {
    if (!title.trim()) {
      setErrorMessage("Please enter a blog title.");
      return;
    }
    if (!thumbnailUrl) {
      setErrorMessage("Please upload a thumbnail image.");
      return;
    }
    if (!content.trim()) {
      setErrorMessage("Please write article content.");
      return;
    }

    setSaving(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/blogs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          category,
          seoTitle: seoTitle || title,
          seoDescription: seoDescription,
          tags,
          thumbnailUrl,
          content,
          readTime,
          authorName,
          authorRole,
          status: submitStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update blog post");
      }

      router.push("/admin/blogs");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to update blog article");
      setSaving(false);
    }
  };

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
              Publication editing is strictly restricted to Executive Administrators.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/admin/bookings"
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs shadow-md transition"
            >
              Go to Site Jobs &amp; Dispatch →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-zinc-400 space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin mx-auto" />
        <p>Loading Blog Details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* 1. Header with Back Button & View Live link */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-bold text-lg">✏️</span>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Edit Blog Post
            </h1>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Update article content, Cloudinary media assets, and SEO parameters
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {slug && (
            <Link
              href={`/blogs/${slug}`}
              target="_blank"
              className="px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <span>View Live Article</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
            </Link>
          )}

          <Link
            href="/admin/blogs"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white hover:border-white/[0.18] transition w-fit"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Blogs</span>
          </Link>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 2. Metadata Grid */}
      <div className="p-6 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08] space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Blog Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-200 flex items-center gap-1">
              <span>Blog Title</span>
              <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          {/* URL Slug */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-200 flex items-center justify-between">
              <span>URL Slug</span>
              <span className="text-[10px] text-zinc-500 font-mono">/blogs/{slug}</span>
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white font-mono focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-200 flex items-center gap-1">
              <span>Category</span>
              <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {popularCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`text-[10px] px-2 py-0.5 rounded-md font-medium border transition ${
                    category === c
                      ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
                      : "bg-[#08080A] text-zinc-400 border-white/[0.08] hover:text-white"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* SEO Meta Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-200">SEO Meta Title</label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          {/* SEO Meta Description */}
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-bold text-zinc-200">SEO Meta Description</label>
            <input
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-200">Tags (comma separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          {/* Thumbnail Image (Cloudinary) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-200 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span>Thumbnail Image</span>
                <span className="text-red-400">*</span>
              </span>
              <span className="text-[10px] text-amber-400 font-mono">Cloudinary CDN</span>
            </label>

            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingThumbnail}
                className="px-4 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-2 transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                <span>{uploadingThumbnail ? "Uploading to Cloudinary..." : "Replace Image"}</span>
              </button>

              <span className="text-[11px] text-zinc-500 truncate flex-1">
                {thumbnailUrl ? "✓ Cloudinary Image Linked" : "No file chosen"}
              </span>
            </div>

            {thumbnailUrl && (
              <div className="relative mt-2 w-36 h-20 rounded-xl overflow-hidden border border-amber-400/40 bg-[#08080A] group">
                <img src={thumbnailUrl} alt="Thumbnail Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={handleRemoveThumbnail}
                  className="absolute inset-0 bg-black/75 flex items-center justify-center text-red-400 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  title="Delete from Cloudinary"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Rich Editor */}
      <div className="p-6 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 text-base">✍️</span>
            <label className="text-xs font-bold text-zinc-200">
              Blog Article Content <span className="text-red-400">*</span>
            </label>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs font-semibold w-fit">
            <button
              type="button"
              onClick={() => setActiveTab("write")}
              className={`px-3 py-1 rounded-lg transition ${
                activeTab === "write" ? "bg-zinc-900 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Write
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1.5 ${
                activeTab === "preview"
                  ? "bg-amber-400/20 text-amber-300"
                  : "text-zinc-400 hover:text-amber-400"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Article Preview</span>
            </button>
          </div>
        </div>

        {activeTab === "write" && (
          <div className="p-2 rounded-xl bg-[#08080A] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => insertTextAtCursor("<strong>", "</strong>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-black transition border border-transparent hover:border-white/[0.18]"
                title="Bold"
              >
                B
              </button>

              <button
                type="button"
                onClick={() => insertTextAtCursor("<em>", "</em>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs italic font-serif transition border border-transparent hover:border-white/[0.18]"
                title="Italic"
              >
                /
              </button>

              <div className="h-4 w-[1px] bg-zinc-900 mx-1" />

              <button
                type="button"
                onClick={() => insertTextAtCursor("<h1>", "</h1>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-bold transition border border-transparent hover:border-white/[0.18]"
                title="Heading 1"
              >
                H1
              </button>

              <button
                type="button"
                onClick={() => insertTextAtCursor("<h2>", "</h2>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-bold transition border border-transparent hover:border-white/[0.18]"
                title="Heading 2"
              >
                H2
              </button>

              <button
                type="button"
                onClick={() => insertTextAtCursor("<h3>", "</h3>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-bold transition border border-transparent hover:border-white/[0.18]"
                title="Heading 3"
              >
                H3
              </button>

              <div className="h-4 w-[1px] bg-zinc-900 mx-1" />

              <button
                type="button"
                onClick={() => insertTextAtCursor("<ul>\n  <li>", "</li>\n</ul>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs transition border border-transparent hover:border-white/[0.18] flex items-center gap-1"
                title="Bullet List"
              >
                <span>• List</span>
              </button>

              <button
                type="button"
                onClick={() => insertTextAtCursor("<ol>\n  <li>", "</li>\n</ol>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs transition border border-transparent hover:border-white/[0.18] flex items-center gap-1"
                title="Numbered List"
              >
                <span>1. List</span>
              </button>

              <div className="h-4 w-[1px] bg-zinc-900 mx-1" />

              <input
                ref={inlineImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleInlineImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => inlineImageInputRef.current?.click()}
                disabled={uploadingInlineImage}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-amber-400 hover:text-amber-300 text-xs transition border border-transparent hover:border-white/[0.18] flex items-center gap-1.5"
                title="Upload & Insert Cloudinary Image"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{uploadingInlineImage ? "Uploading..." : "Image"}</span>
              </button>

              <button
                type="button"
                onClick={() => insertTextAtCursor("<code>", "</code>")}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-mono transition border border-transparent hover:border-white/[0.18]"
                title="Code"
              >
                {"</> Code"}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (window.confirm("Clear all blog content?")) setContent("");
              }}
              className="px-3 py-1 rounded-lg border border-red-500/60 text-red-400 hover:bg-red-500/10 text-xs font-semibold transition"
            >
              Clear
            </button>
          </div>
        )}

        {activeTab === "write" ? (
          <>
            <textarea
              ref={textareaRef}
              rows={16}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-4 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs sm:text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400 transition font-mono leading-relaxed resize-y"
            />

            {/* Uploaded Article Images Panel */}
            {articleImages.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                    <span>Uploaded Cloudinary Images (Project: <span className="font-mono text-amber-300">solarshinex/content</span>)</span>
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">{articleImages.length} image(s)</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {articleImages.map((imgUrl, i) => (
                    <div
                      key={i}
                      className="group relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#0F0F13] aspect-video shadow-md"
                    >
                      <img src={imgUrl} alt="Article asset" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            insertTextAtCursor(`\n<img src="${imgUrl}" alt="Solar Diagram" class="rounded-2xl my-6 w-full object-cover border border-white/[0.08] shadow-xl" />\n`);
                          }}
                          className="px-2 py-1 rounded bg-amber-400 text-zinc-950 font-bold text-[10px] hover:bg-amber-300 transition"
                          title="Insert Into Content"
                        >
                          + Insert
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInlineImage(imgUrl)}
                          className="p-1 rounded bg-red-600 hover:bg-red-500 text-white transition"
                          title="Delete from Cloudinary"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="p-6 rounded-xl bg-[#08080A] border border-white/[0.08] min-h-[400px]">
            <div className="max-w-3xl mx-auto space-y-4">
              <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-400/10 text-amber-300 border border-amber-400/20">
                {category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{title}</h1>

              {thumbnailUrl && (
                <div className="rounded-2xl overflow-hidden border border-white/[0.08] my-4 max-h-80 w-full">
                  <img src={thumbnailUrl} alt={title} className="w-full h-full object-cover" />
                </div>
              )}

              <div
                className="prose prose-invert max-w-none text-zinc-300 text-sm leading-relaxed space-y-4 [&>h2]:text-xl [&>h2]:font-bold [&>h2]:text-white [&>h2]:pt-4 [&>h3]:text-base [&>h3]:font-bold [&>h3]:text-amber-400 [&>p]:leading-relaxed [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5 [&>blockquote]:border-l-2 [&>blockquote]:border-amber-400 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-zinc-400"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. Bottom Publishing Bar */}
      <div className="p-5 rounded-2xl bg-[#0B0B0F]/75 border border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span>Author:</span>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-[#08080A] border border-white/[0.08] text-white text-xs w-36 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Read Time:</span>
            <input
              type="text"
              value={readTime}
              onChange={(e) => setReadTime(e.target.value)}
              placeholder="e.g. 5 min read"
              className="px-2.5 py-1 rounded-lg bg-[#08080A] border border-white/[0.08] text-white text-xs w-28 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleSubmit("DRAFT")}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold transition cursor-pointer"
          >
            Save as Draft
          </button>

          <button
            type="button"
            onClick={() => handleSubmit("PUBLISHED")}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs flex items-center gap-2 transition shadow-[0_0_25px_rgba(245,158,11,0.3)] active:scale-95 cursor-pointer"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 rounded-full border-2 border-[#08080A] border-t-transparent animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-zinc-950" />
                <span>Update Blog Post</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
