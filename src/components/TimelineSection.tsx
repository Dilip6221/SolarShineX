"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Clock,
  X,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Images,
  Film,
  Sparkles,
  LayoutGrid,
  ArrowRight,
  Download,
  Loader2,
} from "lucide-react";
import type { TimelineMediaItem } from "@/lib/timelineMedia";
import { Reveal } from "@/components/Reveal";

interface PublicMilestone {
  id: number;
  year: string;
  title: string;
  description: string | null;
  media: TimelineMediaItem[];
  displayOrder: number;
}

export default function TimelineSection() {
  const [milestones, setMilestones] = useState<PublicMilestone[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxMode, setLightboxMode] = useState<"single" | "grid">("single");
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [stageDragX, setStageDragX] = useState(0);
  const [lightboxDragX, setLightboxDragX] = useState(0);

  // History Back-button management refs (matches BookingModal 1-step back pattern)
  const pushedLightboxHistoryRef = useRef(false);
  const ignoreNextPopRef = useRef(false);
  const lightboxOpenRef = useRef(false);
  lightboxOpenRef.current = lightboxOpen;

  // Touch & drag tracking refs for responsive touchscreen sliding
  const gestureRef = useRef<{
    target: "stage" | "lightbox" | null;
    startX: number;
    startY: number;
    lastDx: number;
    axis: "x" | "y" | null;
  }>({ target: null, startX: 0, startY: 0, lastDx: 0, axis: null });
  const suppressClickUntilRef = useRef(0);

  useEffect(() => {
    fetch("/api/timeline")
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.milestones)) {
          setMilestones(data.milestones);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, milestones.length - 1));
  const activeMilestone = milestones[safeActiveIdx];
  const mediaList = activeMilestone?.media ?? [];
  const safeMediaIdx = Math.min(activeMediaIdx, Math.max(0, mediaList.length - 1));
  const activeMedia = mediaList[safeMediaIdx];

  const photoCount = mediaList.filter((m) => m.resourceType === "image").length;
  const videoCount = mediaList.filter((m) => m.resourceType === "video").length;

  const selectMilestone = (idx: number) => {
    setActiveIdx(idx);
    setActiveMediaIdx(0);
  };

  const stepMedia = useCallback(
    (delta: number) => {
      if (mediaList.length <= 1) return;
      setActiveMediaIdx(
        (prev) => (prev + delta + mediaList.length) % mediaList.length
      );
    },
    [mediaList.length]
  );

  // Open Lightbox & push single history entry so phone/browser Back closes only the modal (1 step)
  const openLightbox = useCallback((mode: "single" | "grid") => {
    setLightboxMode(mode);
    setLightboxOpen(true);
  }, []);

  // Unified close handler: X button, backdrop click, or Escape pops only our synthetic entry
  const closeLightbox = useCallback((options?: { skipHistoryBack?: boolean }) => {
    setLightboxOpen(false);
    setLightboxDragX(0);
    if (
      !options?.skipHistoryBack &&
      typeof window !== "undefined" &&
      pushedLightboxHistoryRef.current
    ) {
      pushedLightboxHistoryRef.current = false;
      ignoreNextPopRef.current = true;
      window.history.back();
    } else {
      pushedLightboxHistoryRef.current = false;
    }
  }, []);

  // Mount-level capture listener so Next.js AppRouter never hijacks modal Back presses
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        e.stopImmediatePropagation();
        return;
      }
      if (pushedLightboxHistoryRef.current && lightboxOpenRef.current) {
        pushedLightboxHistoryRef.current = false;
        e.stopImmediatePropagation();
        setLightboxOpen(false);
        setLightboxDragX(0);
      }
    };

    const onHashChange = () => {
      if (
        pushedLightboxHistoryRef.current &&
        lightboxOpenRef.current &&
        window.location.hash !== "#timeline-gallery"
      ) {
        pushedLightboxHistoryRef.current = false;
        setLightboxOpen(false);
        setLightboxDragX(0);
      }
    };

    window.addEventListener("popstate", onPopState, true);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("popstate", onPopState, true);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  // Push single #timeline-gallery history state whenever lightbox opens
  useEffect(() => {
    if (!lightboxOpen || typeof window === "undefined") return;
    ignoreNextPopRef.current = false;
    if (!pushedLightboxHistoryRef.current) {
      const baseUrl = `${window.location.pathname}${window.location.search}`;
      window.history.pushState(
        { ...(window.history.state || {}), ssxTimelineLightbox: true },
        "",
        `${baseUrl}#timeline-gallery`
      );
      pushedLightboxHistoryRef.current = true;
    }
  }, [lightboxOpen]);

  // Subtle auto-advance reel when toggled ON by visitor
  useEffect(() => {
    if (!autoPlay || lightboxOpen || mediaList.length <= 1) return;
    if (activeMedia?.resourceType === "video") return;
    const timer = setInterval(() => {
      setActiveMediaIdx((prev) => (prev + 1) % mediaList.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [autoPlay, lightboxOpen, mediaList.length, activeMedia?.resourceType]);

  // Keyboard navigation + body scroll lock while Lightbox is open
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (
        lightboxMode === "single" &&
        e.key === "ArrowRight" &&
        mediaList.length > 1
      ) {
        stepMedia(1);
      } else if (
        lightboxMode === "single" &&
        e.key === "ArrowLeft" &&
        mediaList.length > 1
      ) {
        stepMedia(-1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, lightboxMode, mediaList.length, closeLightbox, stepMedia]);

  // Clean file download handler for both local images & Cloudinary remote assets
  const handleDownloadMedia = async (
    item: TimelineMediaItem,
    index: number
  ) => {
    if (!activeMilestone) return;
    const key = `${item.url}-${index}`;
    if (downloadingKey === key) return;
    setDownloadingKey(key);

    const extFromUrl = item.url.split("?")[0].split(".").pop()?.toLowerCase();
    const validExt =
      extFromUrl && /^[a-z0-9]{2,5}$/.test(extFromUrl)
        ? extFromUrl
        : item.resourceType === "video"
        ? "mp4"
        : "jpg";
    const safeYear = activeMilestone.year.replace(/[^a-zA-Z0-9_-]/g, "");
    const filename = `SolarShineX-${safeYear}-${String(index + 1).padStart(
      2,
      "0"
    )}.${validExt}`;

    const triggerAnchor = (href: string, downloadName?: string) => {
      const a = document.createElement("a");
      a.href = href;
      if (downloadName) a.download = downloadName;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    try {
      const res = await fetch(item.url, { mode: "cors" });
      if (!res.ok) throw new Error("Fetch failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      triggerAnchor(blobUrl, filename);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch {
      const attachmentUrl = item.url.includes("res.cloudinary.com") && item.url.includes("/upload/")
        ? item.url.replace("/upload/", "/upload/fl_attachment/")
        : item.url;
      triggerAnchor(attachmentUrl, filename);
    } finally {
      setTimeout(() => setDownloadingKey((cur) => (cur === key ? null : cur)), 600);
    }
  };

  // Tactile Touch & Pointer Swipe Handlers (work smoothly on phone & touchscreens)
  const startSwipe = (
    target: "stage" | "lightbox",
    clientX: number,
    clientY: number
  ) => {
    gestureRef.current = {
      target,
      startX: clientX,
      startY: clientY,
      lastDx: 0,
      axis: null,
    };
  };

  const moveSwipe = (
    target: "stage" | "lightbox",
    clientX: number,
    clientY: number
  ) => {
    const g = gestureRef.current;
    if (g.target !== target || mediaList.length <= 1) return;
    const dx = clientX - g.startX;
    const dy = clientY - g.startY;
    g.lastDx = dx;

    if (g.axis === null && Math.hypot(dx, dy) > 8) {
      g.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }

    if (g.axis === "x") {
      const clamped = Math.max(-100, Math.min(100, dx * 0.55));
      if (target === "stage") setStageDragX(clamped);
      else setLightboxDragX(clamped);
    }
  };

  const endSwipe = (target: "stage" | "lightbox") => {
    const g = gestureRef.current;
    if (g.target !== target) return;
    const didHorizontalSwipe = g.axis === "x" && Math.abs(g.lastDx) > 36;
    const dx = g.lastDx;

    gestureRef.current = {
      target: null,
      startX: 0,
      startY: 0,
      lastDx: 0,
      axis: null,
    };
    setStageDragX(0);
    setLightboxDragX(0);

    if (didHorizontalSwipe && mediaList.length > 1) {
      suppressClickUntilRef.current = Date.now() + 260;
      stepMedia(dx < 0 ? 1 : -1);
    }
  };

  if (!loaded || milestones.length === 0 || !activeMilestone) {
    return null;
  }

  const progressPct =
    milestones.length > 1 ? (safeActiveIdx / (milestones.length - 1)) * 100 : 100;
  const activeDownloadKey = activeMedia
    ? `${activeMedia.url}-${safeMediaIdx}`
    : null;
  const isDownloadingActive =
    activeDownloadKey !== null && downloadingKey === activeDownloadKey;

  return (
    <section
      id="journey"
      className="relative py-16 sm:py-24 scroll-mt-20 bg-[#070709] border-y border-white/[0.06] overflow-x-clip"
    >
      {/* Layered Ambient Solar Gold & Emerald Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/3 w-[520px] h-[340px] rounded-full bg-amber-500/[0.08] blur-[130px] animate-ssx-orb"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/4 w-[420px] h-[280px] rounded-full bg-emerald-500/[0.05] blur-[120px] animate-ssx-orb"
      />

      {/* Giant Architectural Ghost Year Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block absolute top-12 right-8 lg:right-16 font-cinzel text-[140px] lg:text-[210px] font-bold leading-none text-white/[0.025] tracking-tighter transition-all duration-500"
      >
        {activeMilestone.year}
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Top Editorial Header + Chronology Status */}
        <Reveal variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-400/10 text-amber-300 border border-amber-400/25 shadow-[0_0_20px_rgba(245,158,11,0.12)]">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Interactive Journey Chronicle</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-editorial font-bold text-white tracking-tight leading-[1.08]">
              How{" "}
              <span className="italic gold-gradient-text font-sans font-black">
                SolarShineX
              </span>{" "}
              Evolved
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Explore every field breakthrough from our first deionized water rig to automated telemetry across Gujarat.
            </p>
          </div>

          {/* Luxury Telemetry Stepper */}
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <div className="px-4 py-2 rounded-full bg-[#111118]/90 backdrop-blur-md border border-white/[0.09] flex items-center gap-2.5 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-xs font-bold text-zinc-200 tracking-wider">
                CHAPTER {String(safeActiveIdx + 1).padStart(2, "0")} /{" "}
                {String(milestones.length).padStart(2, "0")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => selectMilestone(Math.max(0, safeActiveIdx - 1))}
              disabled={safeActiveIdx === 0}
              aria-label="Previous milestone"
              className="w-10 h-10 rounded-full bg-[#12121A] hover:bg-amber-400/15 border border-white/[0.1] hover:border-amber-400/45 flex items-center justify-center text-white disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer shadow-lg"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                selectMilestone(Math.min(milestones.length - 1, safeActiveIdx + 1))
              }
              disabled={safeActiveIdx === milestones.length - 1}
              aria-label="Next milestone"
              className="w-10 h-10 rounded-full bg-[#12121A] hover:bg-amber-400/15 border border-white/[0.1] hover:border-amber-400/45 flex items-center justify-center text-white disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer shadow-lg"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          </div>
        </Reveal>

        {/* Horizontal Illuminated Timeline Horizon Track */}
        <Reveal variant="up" delay={90}>
        <div className="relative rounded-2xl bg-[#0D0D13]/90 backdrop-blur-xl border border-white/[0.08] p-3 sm:p-4 shadow-2xl">
          <div className="relative overflow-x-auto no-scrollbar">
            <div className="relative flex items-center justify-between min-w-max sm:min-w-0 gap-3 sm:gap-4 px-1 py-1">
              {/* Illuminated Background Spine Track (Desktop) */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute left-8 right-8 top-1/2 -translate-y-1/2 h-[2px] bg-white/[0.08] rounded-full overflow-hidden"
              >
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 shadow-[0_0_12px_rgba(245,158,11,0.85)] transition-all duration-500 ease-out"
                />
              </div>

              {milestones.map((m, idx) => {
                const isSelected = idx === safeActiveIdx;
                const isPassed = idx <= safeActiveIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectMilestone(idx)}
                    className={`relative z-10 flex items-center gap-2.5 px-3.5 sm:px-4 py-2 rounded-full border transition-all duration-300 cursor-pointer shrink-0 ${
                      isSelected
                        ? "bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 border-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.45)] scale-[1.03]"
                        : isPassed
                        ? "bg-[#161620] text-amber-200 border-amber-400/35 hover:border-amber-400/70"
                        : "bg-[#111118] text-zinc-400 border-white/[0.08] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span className="relative flex h-2 w-2 items-center justify-center">
                      {isSelected && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-zinc-950/75" />
                      )}
                      <span
                        className={`relative w-2 h-2 rounded-full transition ${
                          isSelected
                            ? "bg-zinc-950"
                            : isPassed
                            ? "bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                            : "bg-zinc-600"
                        }`}
                      />
                    </span>
                    <span className="font-mono text-xs sm:text-sm font-black tracking-wide">
                      {m.year}
                    </span>
                    {m.media.length > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          isSelected
                            ? "bg-black/15 text-zinc-950"
                            : "bg-white/[0.07] text-zinc-400"
                        }`}
                      >
                        {m.media.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        </Reveal>

        {/* Main Luxury Bento Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT PANEL: Editorial Chapter Story + Thumbnail Chapter Index */}
          <Reveal
            variant="left"
            delay={140}
            className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#13131B] via-[#0E0E14] to-[#09090D] border border-white/[0.09] p-5 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]"
          >
            <div key={activeMilestone.id} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-cinzel text-4xl sm:text-5xl font-bold gold-gradient-text leading-none">
                    {activeMilestone.year}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400">
                    Milestone
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {photoCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[10px] font-semibold text-zinc-300">
                      <Images className="w-3 h-3 text-amber-400" />
                      <span>{photoCount}</span>
                    </span>
                  )}
                  {videoCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[10px] font-semibold text-zinc-300">
                      <Film className="w-3 h-3 text-emerald-400" />
                      <span>{videoCount}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <h3 className="text-xl sm:text-2xl font-black text-white leading-snug tracking-tight">
                  {activeMilestone.title}
                </h3>
                {activeMilestone.description && (
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {activeMilestone.description}
                  </p>
                )}
              </div>
            </div>

            {/* Compact Visual Chapter Index (Desktop) */}
            <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-white/[0.07]">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold text-zinc-500 px-1 mb-0.5">
                <span>Timeline Chapters</span>
                {safeActiveIdx < milestones.length - 1 && (
                  <button
                    type="button"
                    onClick={() => selectMilestone(safeActiveIdx + 1)}
                    className="text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer normal-case tracking-normal text-[11px]"
                  >
                    <span>Next: {milestones[safeActiveIdx + 1].year}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="space-y-1.5 max-h-[245px] overflow-y-auto pr-1 no-scrollbar">
                {milestones.map((m, idx) => {
                  const active = idx === safeActiveIdx;
                  const coverImg = m.media.find((x) => x.resourceType === "image");
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => selectMilestone(idx)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all cursor-pointer group ${
                        active
                          ? "bg-amber-400/[0.11] border-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.12)]"
                          : "bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.05] hover:border-white/15"
                      }`}
                    >
                      <div className="w-11 h-9 rounded-lg overflow-hidden bg-black/60 border border-white/10 shrink-0 flex items-center justify-center">
                        {coverImg ? (
                          <img
                            src={coverImg.url}
                            alt={m.year}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-mono text-[10px] font-bold text-amber-400">
                            {m.year}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-mono font-black ${
                              active ? "text-amber-300" : "text-zinc-400"
                            }`}
                          >
                            {m.year}
                          </span>
                          {m.media.length > 0 && (
                            <span className="text-[10px] text-zinc-500 font-semibold">
                              {m.media.length} media
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-xs font-bold truncate ${
                            active
                              ? "text-white"
                              : "text-zinc-300 group-hover:text-white"
                          }`}
                        >
                          {m.title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Reveal>

          {/* RIGHT PANEL: Cinema Spotlight Frame + Interactive Filmstrip Dock */}
          <Reveal
            variant="right"
            delay={180}
            className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#12121A] to-[#0B0B10] border border-white/[0.1] p-3.5 sm:p-5 flex flex-col justify-between gap-4 shadow-[0_25px_70px_-20px_rgba(0,0,0,0.9)]"
          >
            {activeMedia ? (
              <div
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) startSwipe("stage", t.clientX, t.clientY);
                }}
                onTouchMove={(e) => {
                  const t = e.touches[0];
                  if (t) moveSwipe("stage", t.clientX, t.clientY);
                }}
                onTouchEnd={() => endSwipe("stage")}
                onTouchCancel={() => endSwipe("stage")}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse") return;
                  startSwipe("stage", e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType !== "mouse") return;
                  moveSwipe("stage", e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (e.pointerType !== "mouse") return;
                  endSwipe("stage");
                }}
                className="relative rounded-2xl overflow-hidden bg-black border border-white/[0.08] aspect-[16/10] group shadow-inner touch-pan-y select-none"
              >
                {activeMedia.resourceType === "video" ? (
                  <video
                    key={activeMedia.url}
                    src={activeMedia.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (Date.now() < suppressClickUntilRef.current) return;
                      openLightbox("single");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openLightbox("single");
                      }
                    }}
                    style={{
                      transform:
                        stageDragX !== 0
                          ? `translateX(${stageDragX}px)`
                          : undefined,
                    }}
                    className={`w-full h-full relative cursor-zoom-in overflow-hidden ${
                      stageDragX === 0 ? "transition-transform duration-200 ease-out" : ""
                    }`}
                    aria-label={`Open full view for ${activeMilestone.title}`}
                  >
                    <img
                      key={`${activeMedia.url}-${safeMediaIdx}`}
                      src={activeMedia.url}
                      alt={`${activeMilestone.year} — ${activeMilestone.title}`}
                      draggable={false}
                      className="w-full h-full object-cover animate-ssx-kenburns pointer-events-none"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/45" />
                  </div>
                )}

                {/* Top Floating Glass HUD Bar */}
                <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-xl border border-white/15 text-[11px] font-bold text-white shadow-lg">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span className="font-mono text-amber-300">
                      {activeMilestone.year}
                    </span>
                    <span className="hidden sm:inline text-zinc-300">
                      Field Archive
                    </span>
                  </div>

                  <div className="pointer-events-auto flex items-center gap-1.5">
                    {mediaList.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAutoPlay((p) => !p);
                          }}
                          aria-label={autoPlay ? "Pause slideshow" : "Auto-play reel"}
                          className={`px-2.5 py-1.5 rounded-full backdrop-blur-xl border text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shadow-lg ${
                            autoPlay
                              ? "bg-amber-400 text-zinc-950 border-amber-200"
                              : "bg-black/70 hover:bg-black/90 text-zinc-200 border-white/15"
                          }`}
                        >
                          {autoPlay ? (
                            <Pause className="w-3 h-3" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span className="hidden sm:inline">
                            {autoPlay ? "Playing" : "Auto"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLightbox("grid");
                          }}
                          aria-label="Open mosaic grid"
                          className="px-2.5 py-1.5 rounded-full bg-black/70 hover:bg-black/90 backdrop-blur-xl border border-white/15 text-[11px] font-bold text-zinc-200 flex items-center gap-1 transition cursor-pointer shadow-lg"
                        >
                          <LayoutGrid className="w-3 h-3 text-amber-400" />
                          <span className="hidden sm:inline">
                            All ({mediaList.length})
                          </span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadMedia(activeMedia, safeMediaIdx);
                      }}
                      aria-label="Download current media"
                      title="Download photo"
                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-full bg-black/70 hover:bg-emerald-400 hover:text-zinc-950 backdrop-blur-xl border border-white/15 text-[11px] font-bold text-zinc-200 flex items-center gap-1 transition cursor-pointer shadow-lg"
                    >
                      {isDownloadingActive ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-emerald-400 group-hover:text-current" />
                      )}
                      <span className="hidden sm:inline">Save</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openLightbox("single");
                      }}
                      aria-label="Expand lightbox gallery"
                      className="px-3 py-1.5 rounded-full bg-black/70 hover:bg-amber-400 hover:text-zinc-950 backdrop-blur-xl border border-white/15 text-[11px] font-bold text-white flex items-center gap-1.5 transition cursor-pointer shadow-lg"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>
                        {mediaList.length > 1
                          ? `Gallery (${safeMediaIdx + 1}/${mediaList.length})`
                          : "Expand"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Stage Navigation Chevrons */}
                {mediaList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepMedia(-1);
                      }}
                      aria-label="Previous media"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/65 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/20 flex items-center justify-center backdrop-blur-md transition cursor-pointer shadow-xl"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepMedia(1);
                      }}
                      aria-label="Next media"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/65 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/20 flex items-center justify-center backdrop-blur-md transition cursor-pointer shadow-xl"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </>
                )}

                {/* Bottom Caption Pill + Animated Auto-Play Progress Line */}
                {activeMedia.resourceType === "image" && (
                  <>
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-zinc-100">
                      <span className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 font-semibold truncate max-w-[75%]">
                        {activeMilestone.title}
                      </span>
                      {mediaList.length > 1 && (
                        <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md border border-amber-400/35 font-mono font-bold text-amber-300">
                          {String(safeMediaIdx + 1).padStart(2, "0")} /{" "}
                          {String(mediaList.length).padStart(2, "0")}
                        </span>
                      )}
                    </div>

                    {autoPlay && mediaList.length > 1 && (
                      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-[3px] bg-white/10">
                        <div
                          key={`prog-${activeMilestone.id}-${safeMediaIdx}`}
                          style={{ animationDuration: "4.5s" }}
                          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 animate-hero-progress"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              /* Luxury Typographic Plaque when Milestone Has No Media */
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#171722] via-[#101017] to-[#0A0A0F] border border-white/[0.08] p-8 sm:p-10 aspect-[16/9] flex flex-col justify-between">
                <div className="font-cinzel text-6xl sm:text-8xl font-bold text-white/[0.06] select-none leading-none">
                  {activeMilestone.year}
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                    Field Chronicle • {activeMilestone.year}
                  </div>
                  <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                    {activeMilestone.description || activeMilestone.title}
                  </p>
                </div>
              </div>
            )}

            {/* Filmstrip Media Dock */}
            {mediaList.length > 1 && (
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
                  <span className="font-semibold">
                    Chapter Media Reel ({mediaList.length} items • swipe or tap)
                  </span>
                  <button
                    type="button"
                    onClick={() => openLightbox("grid")}
                    className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>View Mosaic ({mediaList.length})</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1 px-0.5">
                  {mediaList.map((item, idx) => {
                    const isThumbActive = idx === safeMediaIdx;
                    return (
                      <button
                        key={`${item.url}-${idx}`}
                        type="button"
                        onClick={() => setActiveMediaIdx(idx)}
                        aria-label={`Select media ${idx + 1} of ${mediaList.length}`}
                        className={`relative shrink-0 w-20 sm:w-24 aspect-[16/10] rounded-xl overflow-hidden border transition-all duration-200 cursor-pointer ${
                          isThumbActive
                            ? "border-amber-400 ring-2 ring-amber-400/50 -translate-y-0.5 shadow-[0_8px_20px_rgba(245,158,11,0.3)] opacity-100"
                            : "border-white/10 opacity-55 hover:opacity-100"
                        }`}
                      >
                        {item.resourceType === "video" ? (
                          <>
                            <video
                              src={item.url}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                              <span className="w-6 h-6 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center shadow">
                                <Play className="w-3 h-3 fill-current ml-0.5" />
                              </span>
                            </span>
                          </>
                        ) : (
                          <img
                            src={item.url}
                            alt={`Thumbnail ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-mono font-bold text-zinc-200">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Reveal>
        </div>
      </div>

      {/* Multi-Media Lightbox (1-Step Back Safe + Touch Swipe + Download + Grid Mosaic) */}
      {lightboxOpen && activeMedia && (
        <div
          onClick={() => closeLightbox()}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-150"
        >
          {/* Top Modal Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-zinc-200"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2.5 py-0.5 rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/30 font-mono font-black shrink-0">
                {activeMilestone.year}
              </span>
              <span className="font-bold truncate">{activeMilestone.title}</span>
              {lightboxMode === "single" && mediaList.length > 1 && (
                <span className="text-zinc-400 font-mono shrink-0">
                  ({safeMediaIdx + 1}/{mediaList.length})
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {lightboxMode === "single" && (
                <button
                  type="button"
                  onClick={() => handleDownloadMedia(activeMedia, safeMediaIdx)}
                  aria-label="Download photo"
                  className="px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-400 text-emerald-300 hover:text-zinc-950 border border-emerald-400/35 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  {isDownloadingActive ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isDownloadingActive ? "Saving..." : "Download"}</span>
                </button>
              )}

              {mediaList.length > 1 && (
                <div className="inline-flex p-1 rounded-full bg-white/[0.06] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setLightboxMode("single")}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      lightboxMode === "single"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    Cinema
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxMode("grid")}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                      lightboxMode === "grid"
                        ? "bg-amber-400 text-zinc-950"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Grid ({mediaList.length})</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => closeLightbox()}
                aria-label="Close gallery"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {lightboxMode === "grid" ? (
            /* Full Mosaic Grid for Viewing 10+ Photos All At Once */
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-6xl mx-auto w-full flex-1 overflow-y-auto my-4 pr-1"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mediaList.map((item, idx) => {
                  const gridKey = `${item.url}-${idx}`;
                  const isGridDownloading = downloadingKey === gridKey;
                  return (
                    <div
                      key={`${item.url}-grid-${idx}`}
                      className={`relative group rounded-2xl overflow-hidden bg-black border aspect-[16/10] transition ${
                        idx === safeMediaIdx
                          ? "border-amber-400 ring-2 ring-amber-400/40"
                          : "border-white/15 hover:border-amber-400/60"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMediaIdx(idx);
                          setLightboxMode("single");
                        }}
                        className="w-full h-full block cursor-pointer text-left"
                      >
                        {item.resourceType === "video" ? (
                          <>
                            <video
                              src={item.url}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                              <span className="w-10 h-10 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center shadow-lg">
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              </span>
                            </span>
                          </>
                        ) : (
                          <img
                            src={item.url}
                            alt={`${activeMilestone.year} media ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          />
                        )}
                      </button>

                      <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-mono font-bold text-amber-300">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadMedia(item, idx);
                        }}
                        aria-label={`Download media ${idx + 1}`}
                        className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/75 hover:bg-emerald-400 text-emerald-300 hover:text-zinc-950 border border-white/15 transition cursor-pointer shadow-lg"
                      >
                        {isGridDownloading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Single Cinema Stage inside Lightbox (Tactile Touch Swipe Enabled!) */}
              <div
                onClick={(e) => e.stopPropagation()}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) startSwipe("lightbox", t.clientX, t.clientY);
                }}
                onTouchMove={(e) => {
                  const t = e.touches[0];
                  if (t) moveSwipe("lightbox", t.clientX, t.clientY);
                }}
                onTouchEnd={() => endSwipe("lightbox")}
                onTouchCancel={() => endSwipe("lightbox")}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse") return;
                  startSwipe("lightbox", e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType !== "mouse") return;
                  moveSwipe("lightbox", e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (e.pointerType !== "mouse") return;
                  endSwipe("lightbox");
                }}
                className="relative max-w-5xl mx-auto w-full flex-1 flex items-center justify-center my-3 min-h-0 touch-pan-y select-none overflow-hidden"
              >
                <div
                  style={{
                    transform:
                      lightboxDragX !== 0
                        ? `translateX(${lightboxDragX}px)`
                        : undefined,
                  }}
                  className={`flex items-center justify-center max-w-full max-h-full ${
                    lightboxDragX === 0
                      ? "transition-transform duration-200 ease-out"
                      : ""
                  }`}
                >
                  {activeMedia.resourceType === "video" ? (
                    <video
                      key={activeMedia.url}
                      src={activeMedia.url}
                      controls
                      autoPlay
                      playsInline
                      className="max-w-full max-h-[72vh] rounded-2xl border border-white/15 bg-black"
                    />
                  ) : (
                    <img
                      key={activeMedia.url}
                      src={activeMedia.url}
                      alt={`${activeMilestone.year} — ${activeMilestone.title}`}
                      draggable={false}
                      className="max-w-full max-h-[72vh] object-contain rounded-2xl border border-white/15 bg-black shadow-2xl pointer-events-none"
                    />
                  )}
                </div>

                {mediaList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepMedia(-1)}
                      aria-label="Previous gallery item"
                      className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/20 flex items-center justify-center transition cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepMedia(1)}
                      aria-label="Next gallery item"
                      className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/20 flex items-center justify-center transition cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Bottom Filmstrip Inside Lightbox */}
              {mediaList.length > 1 && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-4xl mx-auto w-full flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1"
                >
                  {mediaList.map((item, idx) => (
                    <button
                      key={`${item.url}-lb-${idx}`}
                      type="button"
                      onClick={() => setActiveMediaIdx(idx)}
                      className={`relative shrink-0 w-16 aspect-[16/10] rounded-lg overflow-hidden border transition cursor-pointer ${
                        idx === safeMediaIdx
                          ? "border-amber-400 ring-2 ring-amber-400/50"
                          : "border-white/15 opacity-55 hover:opacity-100"
                      }`}
                    >
                      {item.resourceType === "video" ? (
                        <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-amber-400">
                          <Play className="w-4 h-4 fill-current" />
                        </div>
                      ) : (
                        <img
                          src={item.url}
                          alt={`Gallery thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
