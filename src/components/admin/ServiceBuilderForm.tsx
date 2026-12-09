"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
  Video,
  Loader2,
  X,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  Layers,
  ListChecks,
  HelpCircle,
  Package,
  Star,
  SlidersHorizontal,
} from "lucide-react";
import type {
  RichServicePayload,
  ServiceInteractiveSection,
  ServiceBeforeAfterItem,
  ServicePackageTier,
  ServiceFaqItem,
} from "@/lib/serviceContent";

export const SERVICE_ICON_OPTIONS = [
  { name: "Droplets", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  { name: "ThermometerSun", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { name: "Activity", color: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/20" },
  { name: "ShieldCheck", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  { name: "MessageCircle", color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  { name: "Sparkles", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { name: "Zap", color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20" },
  { name: "Wrench", color: "text-zinc-300", bg: "bg-zinc-500/10", border: "border-zinc-500/20" },
  { name: "Sun", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { name: "Award", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
];

interface UploadedSessionAsset {
  url: string;
  publicId?: string;
  resourceType: "image" | "video";
}

interface ServiceBuilderFormProps {
  mode: "create" | "edit";
  initialService?: RichServicePayload | null;
}

function slugifyTitle(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createEmptySection(): ServiceInteractiveSection {
  return {
    title: "",
    subtitle: "",
    description: "",
    imageUrl: "",
    imagePublicId: "",
    videoUrl: "",
    videoPublicId: "",
    points: [""],
    specs: [{ label: "", value: "" }],
  };
}

function createEmptyPackage(): ServicePackageTier {
  return {
    title: "",
    price: "",
    duration: "",
    recommended: false,
    features: [""],
  };
}

function createEmptyFaq(): ServiceFaqItem {
  return { question: "", answer: "" };
}

function createEmptyBeforeAfter(): ServiceBeforeAfterItem {
  return {
    title: "",
    subtitle: "",
    beforeLabel: "Before",
    afterLabel: "After",
    beforeImageUrl: "",
    beforeImagePublicId: "",
    afterImageUrl: "",
    afterImagePublicId: "",
  };
}

export default function ServiceBuilderForm({ mode, initialService }: ServiceBuilderFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const isTechnician = role === "TECHNICIAN";

  // Core Info State
  const [title, setTitle] = useState(initialService?.title || "");
  const [slug, setSlug] = useState(initialService?.slug || "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(mode === "edit");
  const [badge, setBadge] = useState(initialService?.badge || "Core Engineering");
  const [tagline, setTagline] = useState(initialService?.tagline || "");
  const [shortDesc, setShortDesc] = useState(initialService?.shortDesc || "");
  const [description, setDescription] = useState(initialService?.description || "");
  const [price, setPrice] = useState<string>(
    initialService?.price !== null && initialService?.price !== undefined ? String(initialService.price) : ""
  );
  const [duration, setDuration] = useState(initialService?.duration || "45 - 60 Mins");
  const [order, setOrder] = useState<string>(String(initialService?.order ?? 1));
  const [icon, setIcon] = useState(initialService?.icon || "Droplets");
  const [isFeatured, setIsFeatured] = useState<boolean>(Boolean(initialService?.isFeatured));
  const [isActive, setIsActive] = useState<boolean>(initialService?.isActive ?? true);
  const [coverImageUrl, setCoverImageUrl] = useState(initialService?.coverImageUrl || "");
  const [coverImagePublicId, setCoverImagePublicId] = useState(initialService?.coverImagePublicId || "");
  const [features, setFeatures] = useState<string[]>(
    initialService?.features?.length ? initialService.features : ["TDS < 30 PPM Pure Water"]
  );

  // Hero Media State
  const [heroTitle, setHeroTitle] = useState(initialService?.heroTitle || "");
  const [heroSubtitle, setHeroSubtitle] = useState(initialService?.heroSubtitle || "");
  const [heroVideoUrl, setHeroVideoUrl] = useState(initialService?.heroVideoUrl || "");
  const [heroVideoPublicId, setHeroVideoPublicId] = useState(initialService?.heroVideoPublicId || "");

  // Rich CMS Sections
  const [procedures, setProcedures] = useState<string[]>(
    initialService?.procedures?.length ? initialService.procedures : [""]
  );
  const [benefits, setBenefits] = useState<string[]>(
    initialService?.benefits?.length ? initialService.benefits : [""]
  );
  const [interactiveSections, setInteractiveSections] = useState<ServiceInteractiveSection[]>(
    initialService?.interactiveSections?.length ? initialService.interactiveSections : [createEmptySection()]
  );
  const [beforeAfterItems, setBeforeAfterItems] = useState<ServiceBeforeAfterItem[]>(
    initialService?.beforeAfterItems?.length ? initialService.beforeAfterItems : []
  );
  const [packages, setPackages] = useState<ServicePackageTier[]>(
    initialService?.packages?.length ? initialService.packages : [createEmptyPackage()]
  );
  const [faqs, setFaqs] = useState<ServiceFaqItem[]>(
    initialService?.faqs?.length ? initialService.faqs : [createEmptyFaq()]
  );
  const [warrantyText, setWarrantyText] = useState(
    initialService?.warrantyText || "7-Day Spotless Clarity Guarantee • 100% OEM Warranty Safe"
  );

  // Upload & Save UX State
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Track assets uploaded in THIS browser session so Cancel or Remove cleans up Cloudinary orphans
  const sessionUploadsRef = useRef<UploadedSessionAsset[]>([]);
  const savedSuccessfullyRef = useRef(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.role) setRole(d.user.role);
      })
      .catch(() => {});
  }, []);

  // Auto-sync slug when creating
  useEffect(() => {
    if (mode === "create" && !slugManuallyEdited) {
      setSlug(slugifyTitle(title));
    }
  }, [title, mode, slugManuallyEdited]);

  const deleteCloudinaryAssetQuietly = async (
    url?: string | null,
    publicId?: string | null,
    resourceType: "image" | "video" = "image"
  ) => {
    if (!url && !publicId) return;
    if (url && !url.includes("cloudinary.com") && !publicId) return;
    try {
      await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, publicId, resourceType }),
      });
    } catch {
      // Non-blocking cleanup
    }
  };

  const uploadMediaToCloudinary = async (
    file: File,
    uploadKey: string,
    expectedType: "image" | "video"
  ): Promise<{ url: string; publicId: string } | null> => {
    if (isTechnician) {
      setErrorMsg("Read-Only Mode: Only Administrators can upload service media.");
      return null;
    }

    const isVideo = file.type.startsWith("video/");
    if (expectedType === "video" && !isVideo) {
      setErrorMsg("Please select a valid video file (.mp4, .webm, .mov).");
      return null;
    }
    if (expectedType === "image" && isVideo) {
      setErrorMsg("Please select a valid image file (.jpg, .png, .webp).");
      return null;
    }

    setUploadingKey(uploadKey);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "solarshinex/services");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Upload failed");
      }
      sessionUploadsRef.current.push({
        url: data.url,
        publicId: data.publicId,
        resourceType: expectedType,
      });
      return { url: data.url, publicId: data.publicId || "" };
    } catch (err: any) {
      setErrorMsg(err.message || "Cloudinary upload failed.");
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const isSessionUpload = (url?: string | null) =>
    Boolean(url && sessionUploadsRef.current.some((u) => u.url === url));

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const prevUrl = coverImageUrl;
    const prevPid = coverImagePublicId;
    const uploaded = await uploadMediaToCloudinary(file, "cover", "image");
    if (uploaded) {
      if (isSessionUpload(prevUrl)) {
        await deleteCloudinaryAssetQuietly(prevUrl, prevPid, "image");
      }
      setCoverImageUrl(uploaded.url);
      setCoverImagePublicId(uploaded.publicId);
    }
    e.target.value = "";
  };

  const handleHeroVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const prevUrl = heroVideoUrl;
    const prevPid = heroVideoPublicId;
    const uploaded = await uploadMediaToCloudinary(file, "hero-video", "video");
    if (uploaded) {
      if (isSessionUpload(prevUrl)) {
        await deleteCloudinaryAssetQuietly(prevUrl, prevPid, "video");
      }
      setHeroVideoUrl(uploaded.url);
      setHeroVideoPublicId(uploaded.publicId);
    }
    e.target.value = "";
  };

  const handleSectionMediaUpload = async (
    idx: number,
    mediaKind: "image" | "video",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const current = interactiveSections[idx];
    const prevUrl = mediaKind === "image" ? current?.imageUrl : current?.videoUrl;
    const prevPid = mediaKind === "image" ? current?.imagePublicId : current?.videoPublicId;

    const uploaded = await uploadMediaToCloudinary(file, `sec-${idx}-${mediaKind}`, mediaKind);
    if (uploaded) {
      if (isSessionUpload(prevUrl)) {
        await deleteCloudinaryAssetQuietly(prevUrl, prevPid, mediaKind);
      }
      setInteractiveSections((prev) =>
        prev.map((sec, i) =>
          i === idx
            ? mediaKind === "image"
              ? { ...sec, imageUrl: uploaded.url, imagePublicId: uploaded.publicId }
              : { ...sec, videoUrl: uploaded.url, videoPublicId: uploaded.publicId }
            : sec
        )
      );
    }
    e.target.value = "";
  };

  const handleBeforeAfterUpload = async (
    idx: number,
    side: "before" | "after",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const current = beforeAfterItems[idx];
    const prevUrl = side === "before" ? current?.beforeImageUrl : current?.afterImageUrl;
    const prevPid = side === "before" ? current?.beforeImagePublicId : current?.afterImagePublicId;

    const uploaded = await uploadMediaToCloudinary(file, `ba-${idx}-${side}`, "image");
    if (uploaded) {
      if (isSessionUpload(prevUrl)) {
        await deleteCloudinaryAssetQuietly(prevUrl, prevPid, "image");
      }
      setBeforeAfterItems((prev) =>
        prev.map((item, i) =>
          i === idx
            ? side === "before"
              ? { ...item, beforeImageUrl: uploaded.url, beforeImagePublicId: uploaded.publicId }
              : { ...item, afterImageUrl: uploaded.url, afterImagePublicId: uploaded.publicId }
            : item
        )
      );
    }
    e.target.value = "";
  };

  const handleCancel = async () => {
    if (!savedSuccessfullyRef.current && sessionUploadsRef.current.length > 0) {
      await Promise.all(
        sessionUploadsRef.current.map((asset) =>
          deleteCloudinaryAssetQuietly(asset.url, asset.publicId, asset.resourceType)
        )
      );
    }
    router.push("/admin/services");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTechnician) {
      setErrorMsg("Access Restricted: Modifying services requires Administrator clearance.");
      return;
    }
    if (!title.trim() || !description.trim()) {
      setErrorMsg("Service Title and Full Engineering Summary are required.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const iconMeta = SERVICE_ICON_OPTIONS.find((i) => i.name === icon) || SERVICE_ICON_OPTIONS[0];

      const cleanedSections = interactiveSections
        .map((s) => ({
          ...s,
          title: s.title.trim(),
          subtitle: s.subtitle.trim(),
          description: s.description.trim(),
          imageUrl: s.imageUrl?.trim() || undefined,
          imagePublicId: s.imagePublicId?.trim() || undefined,
          videoUrl: s.videoUrl?.trim() || undefined,
          videoPublicId: s.videoPublicId?.trim() || undefined,
          points: s.points.map((p) => p.trim()).filter(Boolean),
          specs: s.specs
            .map((sp) => ({ label: sp.label.trim(), value: sp.value.trim() }))
            .filter((sp) => sp.label || sp.value),
        }))
        .filter((s) => s.title || s.description || s.imageUrl || s.videoUrl);

      const cleanedPackages = packages
        .map((pkg) => ({
          ...pkg,
          title: pkg.title.trim(),
          price: pkg.price.trim(),
          duration: pkg.duration.trim(),
          features: pkg.features.map((f) => f.trim()).filter(Boolean),
        }))
        .filter((pkg) => pkg.title || pkg.price);

      const cleanedFaqs = faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer);

      const cleanedBeforeAfters = beforeAfterItems
        .map((item) => ({
          ...item,
          title: item.title?.trim() || undefined,
          subtitle: item.subtitle?.trim() || undefined,
          beforeLabel: item.beforeLabel?.trim() || "Before",
          afterLabel: item.afterLabel?.trim() || "After",
          beforeImageUrl: item.beforeImageUrl.trim(),
          beforeImagePublicId: item.beforeImagePublicId?.trim() || undefined,
          afterImageUrl: item.afterImageUrl.trim(),
          afterImagePublicId: item.afterImagePublicId?.trim() || undefined,
        }))
        .filter((item) => item.beforeImageUrl && item.afterImageUrl);

      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugifyTitle(title),
        badge: badge.trim() || null,
        tagline: tagline.trim() || null,
        shortDesc: shortDesc.trim() || null,
        description: description.trim(),
        duration: duration.trim() || null,
        isFeatured,
        coverImageUrl: coverImageUrl.trim() || null,
        coverImagePublicId: coverImagePublicId.trim() || null,
        heroTitle: heroTitle.trim() || title.trim(),
        heroSubtitle: heroSubtitle.trim() || null,
        heroVideoUrl: heroVideoUrl.trim() || null,
        heroVideoPublicId: heroVideoPublicId.trim() || null,
        warrantyText: warrantyText.trim() || null,
        icon,
        iconColor: iconMeta.color,
        bgColor: iconMeta.bg,
        borderColor: iconMeta.border,
        features: features.map((f) => f.trim()).filter(Boolean),
        procedures: procedures.map((p) => p.trim()).filter(Boolean),
        benefits: benefits.map((b) => b.trim()).filter(Boolean),
        interactiveSections: cleanedSections,
        beforeAfterItems: cleanedBeforeAfters,
        packages: cleanedPackages,
        faqs: cleanedFaqs,
        price: price ? Number(price) : null,
        order: Number(order) || 1,
        isActive,
      };

      const endpoint =
        mode === "edit" && initialService ? `/api/services/${initialService.id}` : "/api/services";
      const method = mode === "edit" && initialService ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save service");
      }

      savedSuccessfullyRef.current = true;
      setSuccessMsg(
        mode === "edit"
          ? "Service updated cleanly! Redirecting to Services Catalog..."
          : "New dynamic service created! Live at /services/" + (data.service?.slug || payload.slug)
      );

      setTimeout(() => {
        router.push("/admin/services");
        router.refresh();
      }, 900);
    } catch (err: any) {
      setErrorMsg(err.message || "Error saving service.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20 max-w-6xl mx-auto">
      {/* Top Sticky Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="p-2.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-white/[0.18] transition"
            title="Back to Services"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {mode === "edit" ? "Edit Service" : "Create Dynamic Service"}
              </h1>
              {isTechnician && (
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 text-[10px] font-bold uppercase tracking-wider">
                  Read-Only
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Cloudinary-backed builder — updates appear live on{" "}
              <span className="text-amber-400 font-mono">/services/{slug || "your-slug"}</span>, Navbar & Homepage.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {mode === "edit" && slug && (
            <Link
              href={`/services/${slug}`}
              target="_blank"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-zinc-300 hover:text-amber-300 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Live Page</span>
            </Link>
          )}
          {!isTechnician && (
            <button
              type="submit"
              disabled={saving || uploadingKey !== null}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black tracking-wide transition shadow-lg shadow-amber-400/20 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Saving..." : mode === "edit" ? "Update Service" : "Publish Service"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* SECTION 1: CORE INFO */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">Core Info</h2>
          </div>
          <span className="text-[11px] text-zinc-500 font-medium">Card Identity, Pricing & Cover Image</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Service Title *
            </label>
            <input
              type="text"
              required
              disabled={isTechnician}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Zero-Mineral Soft Water Jet Wash"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Category / Badge
            </label>
            <input
              type="text"
              disabled={isTechnician}
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="e.g., Core Engineering"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Tagline
            </label>
            <input
              type="text"
              disabled={isTechnician}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Pure < 30 PPM water for 100% clarity"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              URL Slug
            </label>
            <input
              type="text"
              disabled={isTechnician}
              value={slug}
              onChange={(e) => {
                setSlugManuallyEdited(true);
                setSlug(e.target.value);
              }}
              placeholder="soft-water-wash"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-amber-300 font-mono text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Starting Price (₹)
            </label>
            <input
              type="number"
              disabled={isTechnician}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="699"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Duration
            </label>
            <input
              type="text"
              disabled={isTechnician}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="45 - 60 Mins"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Featured?
            </label>
            <select
              disabled={isTechnician}
              value={isFeatured ? "yes" : "no"}
              onChange={(e) => setIsFeatured(e.target.value === "yes")}
              className="w-full px-3 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
            >
              <option value="yes">Yes (Featured)</option>
              <option value="no">No</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
              Status & Order
            </label>
            <div className="flex items-center gap-2">
              <select
                disabled={isTechnician}
                value={isActive ? "active" : "hidden"}
                onChange={(e) => setIsActive(e.target.value === "active")}
                className="flex-1 px-2.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-xs font-bold focus:border-amber-400 focus:outline-none disabled:opacity-60"
              >
                <option value="active">Live</option>
                <option value="hidden">Draft</option>
              </select>
              <input
                type="number"
                disabled={isTechnician}
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                title="Display Order"
                className="w-16 px-2.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-xs font-mono text-center focus:border-amber-400 focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {/* Cover Image + Short Description */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            <label className="block text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
              Cover Image (Cloudinary)
            </label>
            <div className="rounded-2xl border border-white/[0.08] bg-[#08080A]/70 p-3.5 space-y-3">
              {coverImageUrl ? (
                <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-white/[0.08] bg-[#0F0F13]">
                  <img src={coverImageUrl} alt="Cover preview" className="w-full h-full object-cover" />
                  {!isTechnician && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSessionUpload(coverImageUrl)) {
                          deleteCloudinaryAssetQuietly(coverImageUrl, coverImagePublicId, "image");
                        }
                        setCoverImageUrl("");
                        setCoverImagePublicId("");
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#08080A]/80 hover:bg-red-500/80 text-white border border-white/[0.12] transition"
                      title="Remove Cover Image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="aspect-[16/9] rounded-xl border border-dashed border-white/[0.08] flex flex-col items-center justify-center text-zinc-500 text-xs">
                  <ImageIcon className="w-7 h-7 mb-1.5 opacity-40" />
                  <span>No cover image uploaded</span>
                </div>
              )}

              {!isTechnician && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-bold cursor-pointer transition shrink-0">
                    {uploadingKey === "cover" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingKey === "cover" ? "Uploading..." : "Upload Image"}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
                  </label>
                  <input
                    type="text"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    placeholder="Or paste /images/... URL"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-zinc-300 text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
                Short Description (Homepage Card & Navbar)
              </label>
              <textarea
                rows={2}
                disabled={isTechnician}
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="1-line technical pitch shown on Homepage cards and Navbar menu..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
                Full Engineering Summary *
              </label>
              <textarea
                rows={4}
                required
                disabled={isTechnician}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed multi-sentence explanation of the service methodology, chemistry, and guarantees..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
              />
            </div>

            {/* Icon Badge Selector */}
            <div>
              <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
                Accent Icon
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SERVICE_ICON_OPTIONS.map((opt) => (
                  <button
                    key={opt.name}
                    type="button"
                    disabled={isTechnician}
                    onClick={() => setIcon(opt.name)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                      icon === opt.name
                        ? "bg-amber-400 text-zinc-950 border-amber-400 font-bold"
                        : "bg-[#08080A] text-zinc-400 border-white/[0.08] hover:text-white"
                    }`}
                  >
                    {opt.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Homepage Card Key Bullet Points */}
        <div className="pt-2 border-t border-white/[0.08]">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
              Homepage Card Bullet Specs (3 recommended)
            </label>
            {!isTechnician && (
              <button
                type="button"
                onClick={() => setFeatures((prev) => [...prev, ""])}
                className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Bullet
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {features.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  disabled={isTechnician}
                  value={feat}
                  onChange={(e) =>
                    setFeatures((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`Highlight #${idx + 1}`}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                {!isTechnician && features.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setFeatures((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: HERO MEDIA */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">Hero Media</h2>
          </div>
          <span className="text-[11px] text-zinc-500">Top Showcase Video & Headline on /services/[slug]</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
                Hero Title
              </label>
              <input
                type="text"
                disabled={isTechnician}
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                placeholder="Leave blank to mirror Service Title"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
                Hero Subtitle
              </label>
              <textarea
                rows={3}
                disabled={isTechnician}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                placeholder="Compelling sub-headline shown over the Hero video banner..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white text-sm focus:border-amber-400 focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-2.5">
            <label className="block text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
              Hero Video (Cloudinary MP4 / WebM)
            </label>
            <div className="rounded-2xl border border-white/[0.08] bg-[#08080A]/70 p-3.5 space-y-3">
              {heroVideoUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-white/[0.08] bg-black aspect-[16/9]">
                  <video
                    src={heroVideoUrl}
                    controls
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  {!isTechnician && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSessionUpload(heroVideoUrl)) {
                          deleteCloudinaryAssetQuietly(heroVideoUrl, heroVideoPublicId, "video");
                        }
                        setHeroVideoUrl("");
                        setHeroVideoPublicId("");
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#08080A]/85 hover:bg-red-500/80 text-white border border-white/[0.12] transition"
                      title="Remove Hero Video"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="aspect-[16/9] rounded-xl border border-dashed border-white/[0.08] flex flex-col items-center justify-center text-zinc-500 text-xs">
                  <Video className="w-7 h-7 mb-1.5 opacity-40" />
                  <span>No hero video uploaded (Cover image fallback will be used)</span>
                </div>
              )}

              {!isTechnician && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-bold cursor-pointer transition shrink-0">
                    {uploadingKey === "hero-video" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingKey === "hero-video" ? "Uploading Video..." : "Upload Video"}</span>
                    <input type="file" accept="video/*" className="hidden" onChange={handleHeroVideoUpload} />
                  </label>
                  <input
                    type="text"
                    value={heroVideoUrl}
                    onChange={(e) => setHeroVideoUrl(e.target.value)}
                    placeholder="Or paste /videos/... URL"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-zinc-300 text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: OUR PROCEDURES */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">Our Procedures</h2>
          </div>
          {!isTechnician && (
            <button
              type="button"
              onClick={() => setProcedures((prev) => [...prev, ""])}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-amber-300 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Procedure Step
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {procedures.map((step, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-7 h-9 rounded-lg bg-[#08080A] border border-white/[0.08] text-[11px] font-mono font-bold text-amber-400 flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <input
                type="text"
                disabled={isTechnician}
                value={step}
                onChange={(e) =>
                  setProcedures((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                }
                placeholder={`Procedure Step #${idx + 1}`}
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              {!isTechnician && (
                <button
                  type="button"
                  onClick={() =>
                    setProcedures((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]))
                  }
                  className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: BENEFITS */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">Benefits</h2>
          </div>
          {!isTechnician && (
            <button
              type="button"
              onClick={() => setBenefits((prev) => [...prev, ""])}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-amber-300 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Benefit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {benefits.map((ben, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                disabled={isTechnician}
                value={ben}
                onChange={(e) =>
                  setBenefits((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                }
                placeholder={`Customer Benefit #${idx + 1}`}
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              {!isTechnician && (
                <button
                  type="button"
                  onClick={() =>
                    setBenefits((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]))
                  }
                  className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE SECTIONS */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">
              Interactive Sections
            </h2>
          </div>
          <span className="text-[11px] text-zinc-500">Tabbed Technology / Proof Showcases on Public Page</span>
        </div>

        <div className="space-y-5">
          {interactiveSections.map((sec, sIdx) => (
            <div
              key={sIdx}
              className="rounded-2xl border border-white/[0.08] bg-[#08080A]/60 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-white px-2.5 py-1 rounded-lg bg-[#0F0F13] border border-white/[0.08]">
                  Section #{sIdx + 1}
                </span>
                {!isTechnician && interactiveSections.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setInteractiveSections((prev) => prev.filter((_, i) => i !== sIdx))
                    }
                    className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1 tracking-wider">
                    Title
                  </label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={sec.title}
                    onChange={(e) =>
                      setInteractiveSections((prev) =>
                        prev.map((item, i) => (i === sIdx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    placeholder="e.g., Containerized AquaPure RO+DI Unit"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1 tracking-wider">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={sec.subtitle}
                    onChange={(e) =>
                      setInteractiveSections((prev) =>
                        prev.map((item, i) => (i === sIdx ? { ...item, subtitle: e.target.value } : item))
                      )
                    }
                    placeholder="e.g., Three-Stage Deionized Filtration"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1 tracking-wider">
                  Description
                </label>
                <textarea
                  rows={2}
                  disabled={isTechnician}
                  value={sec.description}
                  onChange={(e) =>
                    setInteractiveSections((prev) =>
                      prev.map((item, i) =>
                        i === sIdx ? { ...item, description: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Technical breakdown for this interactive tab..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Section Media: Image + Video */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
                    Section Image (Cloudinary)
                  </label>
                  {sec.imageUrl && (
                    <div className="relative h-36 rounded-xl overflow-hidden border border-white/[0.08] bg-[#0F0F13]">
                      <img src={sec.imageUrl} alt="Section media" className="w-full h-full object-cover" />
                      {!isTechnician && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isSessionUpload(sec.imageUrl)) {
                              deleteCloudinaryAssetQuietly(sec.imageUrl, sec.imagePublicId, "image");
                            }
                            setInteractiveSections((prev) =>
                              prev.map((item, i) =>
                                i === sIdx ? { ...item, imageUrl: "", imagePublicId: "" } : item
                              )
                            );
                          }}
                          className="absolute top-2 right-2 p-1 rounded-lg bg-[#08080A]/85 text-white hover:bg-red-500/80"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                  {!isTechnician && (
                    <div className="flex gap-2">
                      <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F0F13] border border-white/[0.12] hover:border-amber-400/50 text-xs font-bold text-amber-300 cursor-pointer shrink-0">
                        {uploadingKey === `sec-${sIdx}-image` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleSectionMediaUpload(sIdx, "image", e)}
                        />
                      </label>
                      <input
                        type="text"
                        value={sec.imageUrl || ""}
                        onChange={(e) =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx ? { ...item, imageUrl: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Image URL"
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-zinc-300"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
                    Section Video (Optional Cloudinary)
                  </label>
                  {sec.videoUrl && (
                    <div className="relative h-36 rounded-xl overflow-hidden border border-white/[0.08] bg-black">
                      <video
                        src={sec.videoUrl}
                        controls
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      {!isTechnician && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isSessionUpload(sec.videoUrl)) {
                              deleteCloudinaryAssetQuietly(sec.videoUrl, sec.videoPublicId, "video");
                            }
                            setInteractiveSections((prev) =>
                              prev.map((item, i) =>
                                i === sIdx ? { ...item, videoUrl: "", videoPublicId: "" } : item
                              )
                            );
                          }}
                          className="absolute top-2 right-2 p-1 rounded-lg bg-[#08080A]/85 text-white hover:bg-red-500/80"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                  {!isTechnician && (
                    <div className="flex gap-2">
                      <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F0F13] border border-white/[0.12] hover:border-amber-400/50 text-xs font-bold text-cyan-300 cursor-pointer shrink-0">
                        {uploadingKey === `sec-${sIdx}-video` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Video className="w-3.5 h-3.5" />
                        )}
                        <span>Video</span>
                        <input
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => handleSectionMediaUpload(sIdx, "video", e)}
                        />
                      </label>
                      <input
                        type="text"
                        value={sec.videoUrl || ""}
                        onChange={(e) =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx ? { ...item, videoUrl: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Video URL"
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-zinc-300"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Points + Specs Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-white/[0.07]">
                {/* Points */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
                      Points
                    </span>
                    {!isTechnician && (
                      <button
                        type="button"
                        onClick={() =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx ? { ...item, points: [...item.points, ""] } : item
                            )
                          )
                        }
                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Point
                      </button>
                    )}
                  </div>
                  {sec.points.map((pt, pIdx) => (
                    <div key={pIdx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        disabled={isTechnician}
                        value={pt}
                        onChange={(e) =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx
                                ? {
                                    ...item,
                                    points: item.points.map((x, j) => (j === pIdx ? e.target.value : x)),
                                  }
                                : item
                            )
                          )
                        }
                        placeholder={`Point #${pIdx + 1}`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                      />
                      {!isTechnician && sec.points.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setInteractiveSections((prev) =>
                              prev.map((item, i) =>
                                i === sIdx
                                  ? { ...item, points: item.points.filter((_, j) => j !== pIdx) }
                                  : item
                              )
                            )
                          }
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Specs (Key / Value) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
                      Specs (Metric / Value)
                    </span>
                    {!isTechnician && (
                      <button
                        type="button"
                        onClick={() =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx
                                ? { ...item, specs: [...item.specs, { label: "", value: "" }] }
                                : item
                            )
                          )
                        }
                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Spec
                      </button>
                    )}
                  </div>
                  {sec.specs.map((sp, spIdx) => (
                    <div key={spIdx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        disabled={isTechnician}
                        value={sp.label}
                        onChange={(e) =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx
                                ? {
                                    ...item,
                                    specs: item.specs.map((x, j) =>
                                      j === spIdx ? { ...x, label: e.target.value } : x
                                    ),
                                  }
                                : item
                            )
                          )
                        }
                        placeholder="Label (e.g., Purity)"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                      />
                      <input
                        type="text"
                        disabled={isTechnician}
                        value={sp.value}
                        onChange={(e) =>
                          setInteractiveSections((prev) =>
                            prev.map((item, i) =>
                              i === sIdx
                                ? {
                                    ...item,
                                    specs: item.specs.map((x, j) =>
                                      j === spIdx ? { ...x, value: e.target.value } : x
                                    ),
                                  }
                                : item
                            )
                          )
                        }
                        placeholder="Value (< 30 PPM)"
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#0F0F13] border border-white/[0.08] text-xs text-emerald-300 font-semibold"
                      />
                      {!isTechnician && sec.specs.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setInteractiveSections((prev) =>
                              prev.map((item, i) =>
                                i === sIdx
                                  ? { ...item, specs: item.specs.filter((_, j) => j !== spIdx) }
                                  : item
                              )
                            )
                          }
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {!isTechnician && (
          <button
            type="button"
            onClick={() => setInteractiveSections((prev) => [...prev, createEmptySection()])}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-amber-300 transition"
          >
            <Plus className="w-4 h-4" /> Add Interactive Section
          </button>
        )}
      </section>

      {/* SECTION 6: PACKAGES */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">Packages</h2>
          </div>
          <span className="text-[11px] text-zinc-500">Pricing Tiers Displayed in 3-Column Grid</span>
        </div>

        <div className="space-y-4">
          {packages.map((pkg, pIdx) => (
            <div
              key={pIdx}
              className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
                pkg.recommended
                  ? "border-amber-400/40 bg-amber-500/[0.03]"
                  : "border-white/[0.08] bg-[#08080A]/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                  Package #{pIdx + 1}
                  {pkg.recommended && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                </span>
                {!isTechnician && packages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPackages((prev) => prev.filter((_, i) => i !== pIdx))}
                    className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={pkg.title}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((item, i) => (i === pIdx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    placeholder="Deep Pure + Hotspot Check"
                    className="w-full px-3 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1">
                    Price
                  </label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={pkg.price}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((item, i) => (i === pIdx ? { ...item, price: e.target.value } : item))
                      )
                    }
                    placeholder="₹1,199"
                    className="w-full px-3 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-amber-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1">
                    Duration / Scope
                  </label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={pkg.duration}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((item, i) => (i === pIdx ? { ...item, duration: e.target.value } : item))
                      )
                    }
                    placeholder="6 - 15 kW Villa"
                    className="w-full px-3 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-zinc-400 mb-1">
                    Recommended
                  </label>
                  <select
                    disabled={isTechnician}
                    value={pkg.recommended ? "yes" : "no"}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((item, i) =>
                          i === pIdx ? { ...item, recommended: e.target.value === "yes" } : item
                        )
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes (Most Popular)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase font-bold text-zinc-400 tracking-wider">
                    Included Features
                  </span>
                  {!isTechnician && (
                    <button
                      type="button"
                      onClick={() =>
                        setPackages((prev) =>
                          prev.map((item, i) =>
                            i === pIdx ? { ...item, features: [...item.features, ""] } : item
                          )
                        )
                      }
                      className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Feature
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {pkg.features.map((f, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        disabled={isTechnician}
                        value={f}
                        onChange={(e) =>
                          setPackages((prev) =>
                            prev.map((item, i) =>
                              i === pIdx
                                ? {
                                    ...item,
                                    features: item.features.map((x, j) =>
                                      j === fIdx ? e.target.value : x
                                    ),
                                  }
                                : item
                            )
                          )
                        }
                        placeholder={`Package Feature #${fIdx + 1}`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                      />
                      {!isTechnician && pkg.features.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPackages((prev) =>
                              prev.map((item, i) =>
                                i === pIdx
                                  ? { ...item, features: item.features.filter((_, j) => j !== fIdx) }
                                  : item
                              )
                            )
                          }
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {!isTechnician && (
          <button
            type="button"
            onClick={() => setPackages((prev) => [...prev, createEmptyPackage()])}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-amber-300 transition"
          >
            <Plus className="w-4 h-4" /> Add Package Tier
          </button>
        )}
      </section>

      {/* SECTION 7: FAQS */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">FAQs</h2>
          </div>
          {!isTechnician && (
            <button
              type="button"
              onClick={() => setFaqs((prev) => [...prev, createEmptyFaq()])}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-amber-300 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ
            </button>
          )}
        </div>

        <div className="space-y-3">
          {faqs.map((item, fIdx) => (
            <div key={fIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
              <input
                type="text"
                disabled={isTechnician}
                value={item.question}
                onChange={(e) =>
                  setFaqs((prev) =>
                    prev.map((q, i) => (i === fIdx ? { ...q, question: e.target.value } : q))
                  )
                }
                placeholder="Question"
                className="md:col-span-5 px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-white focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                disabled={isTechnician}
                value={item.answer}
                onChange={(e) =>
                  setFaqs((prev) =>
                    prev.map((q, i) => (i === fIdx ? { ...q, answer: e.target.value } : q))
                  )
                }
                placeholder="Clear technical answer..."
                className="md:col-span-6 px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-zinc-300 focus:border-amber-400 focus:outline-none"
              />
              {!isTechnician && (
                <button
                  type="button"
                  onClick={() =>
                    setFaqs((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== fIdx) : [createEmptyFaq()]))
                  }
                  className="md:col-span-1 p-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 8: BEFORE & AFTER PROOF (OPTIONAL CLOUDINARY) */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">
              Before &amp; After Transformation (Optional)
            </h2>
          </div>
          <span className="text-[11px] text-zinc-400">
            Hidden on public page unless at least one Before &amp; After photo pair is added
          </span>
        </div>

        {beforeAfterItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#08080A]/50 p-6 text-center space-y-3">
            <p className="text-xs text-zinc-400">
              No Before &amp; After comparison added yet. The Before/After section will remain hidden for this service until you upload photos.
            </p>
            {!isTechnician && (
              <button
                type="button"
                onClick={() => setBeforeAfterItems([createEmptyBeforeAfter()])}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-xs font-bold text-amber-300 transition"
              >
                <Plus className="w-4 h-4" /> Add Before &amp; After Pair
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {beforeAfterItems.map((ba, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/[0.08] bg-[#08080A]/60 p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-white px-2.5 py-1 rounded-lg bg-[#0F0F13] border border-white/[0.08]">
                    Transformation #{idx + 1}
                  </span>
                  {!isTechnician && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSessionUpload(ba.beforeImageUrl)) {
                          deleteCloudinaryAssetQuietly(ba.beforeImageUrl, ba.beforeImagePublicId, "image");
                        }
                        if (isSessionUpload(ba.afterImageUrl)) {
                          deleteCloudinaryAssetQuietly(ba.afterImageUrl, ba.afterImagePublicId, "image");
                        }
                        setBeforeAfterItems((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={ba.title || ""}
                    onChange={(e) =>
                      setBeforeAfterItems((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    placeholder="Title (optional, e.g., Dust Layer vs Spotless Solar Glass)"
                    className="px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-white"
                  />
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={ba.subtitle || ""}
                    onChange={(e) =>
                      setBeforeAfterItems((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, subtitle: e.target.value } : item))
                      )
                    }
                    placeholder="Subtitle / Location (optional, e.g., +32% Power Recovery)"
                    className="px-3.5 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-xs text-zinc-300"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* BEFORE PHOTO */}
                  <div className="rounded-xl border border-red-500/20 bg-[#101015]/50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-red-400">
                        Before Photo (Cloudinary)
                      </span>
                      <input
                        type="text"
                        disabled={isTechnician}
                        value={ba.beforeLabel || "Before"}
                        onChange={(e) =>
                          setBeforeAfterItems((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, beforeLabel: e.target.value } : item
                            )
                          )
                        }
                        className="w-24 px-2 py-1 rounded bg-[#08080A] border border-white/[0.08] text-[10px] text-center text-red-300 font-bold uppercase"
                      />
                    </div>

                    {ba.beforeImageUrl ? (
                      <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-white/[0.08] bg-black">
                        <img
                          src={ba.beforeImageUrl}
                          alt="Before preview"
                          className="w-full h-full object-cover"
                        />
                        {!isTechnician && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isSessionUpload(ba.beforeImageUrl)) {
                                deleteCloudinaryAssetQuietly(
                                  ba.beforeImageUrl,
                                  ba.beforeImagePublicId,
                                  "image"
                                );
                              }
                              setBeforeAfterItems((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, beforeImageUrl: "", beforeImagePublicId: "" }
                                    : item
                                )
                              );
                            }}
                            className="absolute top-2 right-2 p-1 rounded-lg bg-[#08080A]/85 text-white hover:bg-red-500/80"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="aspect-[16/9] rounded-xl border border-dashed border-white/[0.08] flex flex-col items-center justify-center text-zinc-500 text-xs">
                        <ImageIcon className="w-6 h-6 mb-1 opacity-40" />
                        <span>Upload Dirty / Before Photo</span>
                      </div>
                    )}

                    {!isTechnician && (
                      <div className="flex gap-2">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-bold cursor-pointer shrink-0">
                          {uploadingKey === `ba-${idx}-before` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>Before Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleBeforeAfterUpload(idx, "before", e)}
                          />
                        </label>
                        <input
                          type="text"
                          value={ba.beforeImageUrl}
                          onChange={(e) =>
                            setBeforeAfterItems((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, beforeImageUrl: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Or paste Before image URL"
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-zinc-300"
                        />
                      </div>
                    )}
                  </div>

                  {/* AFTER PHOTO */}
                  <div className="rounded-xl border border-emerald-500/20 bg-[#101015]/50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                        After Photo (Cloudinary)
                      </span>
                      <input
                        type="text"
                        disabled={isTechnician}
                        value={ba.afterLabel || "After"}
                        onChange={(e) =>
                          setBeforeAfterItems((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, afterLabel: e.target.value } : item
                            )
                          )
                        }
                        className="w-24 px-2 py-1 rounded bg-[#08080A] border border-white/[0.08] text-[10px] text-center text-emerald-300 font-bold uppercase"
                      />
                    </div>

                    {ba.afterImageUrl ? (
                      <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-white/[0.08] bg-black">
                        <img
                          src={ba.afterImageUrl}
                          alt="After preview"
                          className="w-full h-full object-cover"
                        />
                        {!isTechnician && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isSessionUpload(ba.afterImageUrl)) {
                                deleteCloudinaryAssetQuietly(
                                  ba.afterImageUrl,
                                  ba.afterImagePublicId,
                                  "image"
                                );
                              }
                              setBeforeAfterItems((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, afterImageUrl: "", afterImagePublicId: "" }
                                    : item
                                )
                              );
                            }}
                            className="absolute top-2 right-2 p-1 rounded-lg bg-[#08080A]/85 text-white hover:bg-red-500/80"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="aspect-[16/9] rounded-xl border border-dashed border-white/[0.08] flex flex-col items-center justify-center text-zinc-500 text-xs">
                        <ImageIcon className="w-6 h-6 mb-1 opacity-40" />
                        <span>Upload Clean / After Photo</span>
                      </div>
                    )}

                    {!isTechnician && (
                      <div className="flex gap-2">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer shrink-0">
                          {uploadingKey === `ba-${idx}-after` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>After Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleBeforeAfterUpload(idx, "after", e)}
                          />
                        </label>
                        <input
                          type="text"
                          value={ba.afterImageUrl}
                          onChange={(e) =>
                            setBeforeAfterItems((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, afterImageUrl: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Or paste After image URL"
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-xs text-zinc-300"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {!isTechnician && (
              <button
                type="button"
                onClick={() => setBeforeAfterItems((prev) => [...prev, createEmptyBeforeAfter()])}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#08080A] border border-white/[0.08] hover:border-amber-400/40 text-xs font-bold text-amber-300 transition"
              >
                <Plus className="w-4 h-4" /> Add Another Before &amp; After Pair
              </button>
            )}
          </div>
        )}
      </section>

      {/* SECTION 9: WARRANTY */}
      <section className="glass-card rounded-2xl border border-white/[0.08] bg-[#101015]/50 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-amber-400">
            Warranty Guarantee
          </h2>
        </div>
        <input
          type="text"
          disabled={isTechnician}
          value={warrantyText}
          onChange={(e) => setWarrantyText(e.target.value)}
          placeholder="7-Day Spotless Clarity Guarantee • 100% OEM Warranty Safe"
          className="w-full px-4 py-3 rounded-xl bg-[#08080A] border border-white/[0.08] text-sm text-white focus:border-amber-400 focus:outline-none disabled:opacity-60"
        />
      </section>

      {/* Bottom Sticky Submit Footer */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={handleCancel}
          className="px-5 py-2.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] hover:bg-white/[0.08] text-zinc-300 text-xs font-bold transition"
        >
          Cancel
        </button>
        {!isTechnician && (
          <button
            type="submit"
            disabled={saving || uploadingKey !== null}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black tracking-wide transition shadow-lg shadow-amber-400/25 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Saving..." : mode === "edit" ? "Update Service" : "Publish Service"}</span>
          </button>
        )}
      </div>
    </form>
  );
}
