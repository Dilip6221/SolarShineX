"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Maximize2,
  X,
  Columns2,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Code2,
} from "lucide-react";
import type { ServiceBeforeAfterItem } from "@/lib/serviceContent";

interface BeforeAfterComparatorProps {
  items: ServiceBeforeAfterItem[];
  serviceTitle: string;
}

function InteractiveSplitCanvas({
  item,
  heightClass,
  compact = false,
  showPresets = true,
}: {
  item: ServiceBeforeAfterItem;
  heightClass: string;
  compact?: boolean;
  showPresets?: boolean;
}) {
  const [sliderPos, setSliderPos] = useState(50);
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updatePosFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePosFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    updatePosFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  return (
    <div className={showPresets ? "space-y-3" : ""}>
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="slider"
        aria-label="Before and After comparison slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(sliderPos)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setSliderPos((p) => Math.max(0, p - 4));
          if (e.key === "ArrowRight") setSliderPos((p) => Math.min(100, p + 4));
        }}
        className={`relative w-full ${heightClass} ${
          compact ? "rounded-t-2xl" : "rounded-2xl border border-white/[0.12] shadow-2xl"
        } overflow-hidden select-none touch-none cursor-ew-resize bg-[#08080a]`}
      >
        {/* BASE LAYER: AFTER (Clean Restored) */}
        <img
          src={item.afterImageUrl}
          alt={`${item.title || "Solar panel"} — ${item.afterLabel || "After"}`}
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* OVERLAY LAYER: BEFORE (Clipped cleanly to sliderPos) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
        >
          <img
            src={item.beforeImageUrl}
            alt={`${item.title || "Solar panel"} — ${item.beforeLabel || "Before"}`}
            draggable={false}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Bottom Vignette Scrim */}
        {compact && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0d0d11] to-transparent z-[5]" />
        )}

        {/* Floating BEFORE & AFTER Labels */}
        <div
          className={`pointer-events-none absolute ${
            compact ? "top-2.5 left-2.5 px-2 py-0.5 text-[9px]" : "top-4 left-4 px-3 py-1 text-[10px] sm:text-xs"
          } z-10 inline-flex items-center gap-1 rounded-full bg-black/80 backdrop-blur-md border border-red-500/45 text-red-400 font-black uppercase tracking-wider shadow-lg`}
        >
          <AlertCircle className={`${compact ? "w-2.5 h-2.5" : "w-3.5 h-3.5"} text-red-400 shrink-0`} />
          <span>{item.beforeLabel || "Before"}</span>
        </div>

        <div
          className={`pointer-events-none absolute ${
            compact ? "top-2.5 right-2.5 px-2 py-0.5 text-[9px]" : "top-4 right-4 px-3 py-1 text-[10px] sm:text-xs"
          } z-10 inline-flex items-center gap-1 rounded-full bg-black/80 backdrop-blur-md border border-emerald-500/45 text-emerald-400 font-black uppercase tracking-wider shadow-lg`}
        >
          <CheckCircle2 className={`${compact ? "w-2.5 h-2.5" : "w-3.5 h-3.5"} text-emerald-400 shrink-0`} />
          <span>{item.afterLabel || "After"}</span>
        </div>

        {/* VERTICAL LUMINOUS DIVIDER LINE & < > KNOB */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-20 -translate-x-1/2 flex items-center justify-center"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="w-[2px] h-full bg-gradient-to-b from-red-500 via-amber-400 to-emerald-400 shadow-[0_0_16px_rgba(245,158,11,0.9)]" />
          <div
            className={`absolute ${
              compact ? "w-8 h-8" : "w-11 h-11 sm:w-12 sm:h-12"
            } rounded-full bg-[#0c0c10] border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.75)] flex items-center justify-center text-white`}
          >
            <Code2 className={`${compact ? "w-3.5 h-3.5" : "w-5 h-5"} text-amber-300`} />
          </div>
        </div>
      </div>

      {/* Presets (Only in Fullscreen Modal) */}
      {showPresets && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
          <span className="text-zinc-400">
            Drag slider left or right to inspect spotless panel restoration
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSliderPos(92)}
              className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-300 transition"
            >
              {item.beforeLabel || "Before"}
            </button>
            <button
              type="button"
              onClick={() => setSliderPos(50)}
              className="px-2.5 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 transition"
            >
              50 / 50
            </button>
            <button
              type="button"
              onClick={() => setSliderPos(8)}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 transition"
            >
              {item.afterLabel || "After"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BeforeAfterComparator({
  items,
  serviceTitle,
}: BeforeAfterComparatorProps) {
  const validItems = (items || []).filter(
    (item) => Boolean(item?.beforeImageUrl && item?.afterImageUrl)
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [fullscreenIdx, setFullscreenIdx] = useState<number | null>(null);
  const [fullscreenMode, setFullscreenMode] = useState<"SPLIT" | "SIDE_BY_SIDE">("SPLIT");

  const railRef = useRef<HTMLDivElement>(null);
  const pushedHistoryRef = useRef(false);
  const ignoreNextPopRef = useRef(false);
  const fullscreenOpenRef = useRef(false);

  useEffect(() => {
    fullscreenOpenRef.current = fullscreenIdx !== null;
  }, [fullscreenIdx]);

  const closeFullscreen = useCallback((options?: { skipHistoryBack?: boolean }) => {
    setFullscreenIdx(null);
    if (
      !options?.skipHistoryBack &&
      typeof window !== "undefined" &&
      pushedHistoryRef.current
    ) {
      pushedHistoryRef.current = false;
      ignoreNextPopRef.current = true;
      window.history.back();
    } else {
      pushedHistoryRef.current = false;
    }
  }, []);

  // Capture-phase listener so mobile hardware Back closes modal in 1 step without leaving page
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        e.stopImmediatePropagation();
        return;
      }
      if (pushedHistoryRef.current && fullscreenOpenRef.current) {
        pushedHistoryRef.current = false;
        e.stopImmediatePropagation();
        setFullscreenIdx(null);
      }
    };

    const onHashChange = () => {
      if (
        pushedHistoryRef.current &&
        fullscreenOpenRef.current &&
        window.location.hash !== "#before-after-view"
      ) {
        pushedHistoryRef.current = false;
        setFullscreenIdx(null);
      }
    };

    window.addEventListener("popstate", onPopState, true);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("popstate", onPopState, true);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  useEffect(() => {
    if (fullscreenIdx === null || typeof window === "undefined") return;
    ignoreNextPopRef.current = false;
    if (!pushedHistoryRef.current) {
      const baseUrl = `${window.location.pathname}${window.location.search}`;
      window.history.pushState(
        { ...(window.history.state || {}), ssxBeforeAfterLightbox: true },
        "",
        `${baseUrl}#before-after-view`
      );
      pushedHistoryRef.current = true;
    }
  }, [fullscreenIdx !== null]);

  const syncRailMetrics = useCallback(() => {
    const el = railRef.current;
    if (!el || validItems.length === 0) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 12);
    setCanScrollNext(el.scrollLeft < maxScroll - 12);

    const cardWidth = el.scrollWidth / validItems.length;
    if (cardWidth > 0) {
      const idx = Math.round(el.scrollLeft / cardWidth);
      setActiveSlide(Math.max(0, Math.min(validItems.length - 1, idx)));
    }
  }, [validItems.length]);

  useEffect(() => {
    syncRailMetrics();
    window.addEventListener("resize", syncRailMetrics);
    return () => window.removeEventListener("resize", syncRailMetrics);
  }, [syncRailMetrics]);

  useEffect(() => {
    if (fullscreenIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFullscreen();
      if (e.key === "ArrowLeft") {
        setFullscreenIdx((p) =>
          p === null ? null : (p - 1 + validItems.length) % validItems.length
        );
      }
      if (e.key === "ArrowRight") {
        setFullscreenIdx((p) => (p === null ? null : (p + 1) % validItems.length));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [fullscreenIdx, validItems.length, closeFullscreen]);

  // If no valid before/after pairs uploaded by Admin, render nothing
  if (validItems.length === 0) return null;

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const currentModalItem =
    fullscreenIdx !== null ? validItems[fullscreenIdx] || validItems[0] : null;

  return (
    <>
      <section className="py-12 sm:py-16 lg:py-20 bg-[#08080a] border-b border-white/[0.06] relative overflow-x-clip">
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[220px] bg-amber-500/[0.05] blur-[120px] rounded-full" />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7 relative z-10">
          {/* Header Row + Desktop Slider Arrows */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-400">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Visual Cleaning Proof •{" "}
                {validItems.length} {validItems.length === 1 ? "Case" : "Cases"}
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Real <span className="gold-gradient-text">Before &amp; After</span>{" "}
                Transformations
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Drag any card slider left/right to compare, or tap Full View for full-screen high-resolution inspection.
              </p>
            </div>

            {validItems.length > 4 && (
              <div className="hidden md:flex items-center gap-2 shrink-0">
                <span className="text-[11px] font-mono text-zinc-500 mr-1">
                  {String(activeSlide + 1).padStart(2, "0")} /{" "}
                  {String(validItems.length).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={() => scrollRail(-1)}
                  disabled={!canScrollPrev}
                  aria-label="Scroll transformations left"
                  className="w-10 h-10 rounded-full border border-white/15 bg-white/[0.04] hover:border-amber-400 hover:bg-amber-400 hover:text-black text-white flex items-center justify-center transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail(1)}
                  disabled={!canScrollNext}
                  aria-label="Scroll transformations right"
                  className="w-10 h-10 rounded-full border border-white/15 bg-white/[0.04] hover:border-amber-400 hover:bg-amber-400 hover:text-black text-white flex items-center justify-center transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* 4-5 Card Horizontal Slider Showcase */}
          <div className="relative">
            <div
              ref={railRef}
              onScroll={syncRailMetrics}
              className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 pb-3 px-1 -mx-1 touch-pan-x scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            >
              {validItems.map((item, idx) => (
                <article
                  key={idx}
                  className="w-[82vw] max-w-[330px] md:max-w-none md:w-[calc(48%-8px)] lg:w-[calc(23.5%-12px)] xl:w-[calc(22%-12px)] shrink-0 snap-start rounded-2xl border border-white/[0.09] hover:border-amber-400/55 bg-[#0d0d11] shadow-2xl overflow-hidden flex flex-col justify-between group transition-all duration-300"
                >
                  {/* Interactive Draggable Mini Split Canvas */}
                  <div className="relative">
                    <InteractiveSplitCanvas
                      item={item}
                      heightClass="h-[220px] sm:h-[235px]"
                      compact={true}
                      showPresets={false}
                    />
                  </div>

                  {/* Card Footer: Title, Subtitle & Full View Trigger */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between bg-[#0d0d11]">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-400/85">
                          Proof #{String(idx + 1).padStart(2, "0")}
                        </span>
                        {item.subtitle && (
                          <span className="text-[10px] font-bold text-emerald-400 truncate max-w-[150px]">
                            {item.subtitle}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-1">
                        {item.title || `Site Transformation #${idx + 1}`}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFullscreenIdx(idx)}
                      className="w-full py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-amber-400 hover:text-black border border-white/10 hover:border-amber-400 text-xs font-bold text-zinc-100 transition flex items-center justify-center gap-1.5"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Full Screen View</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Subtle Right-Edge Fade Hint on Desktop when > 4 items */}
            {validItems.length > 4 && canScrollNext && (
              <div className="pointer-events-none hidden lg:block absolute top-0 bottom-3 right-0 w-14 bg-gradient-to-l from-[#08080a] via-[#08080a]/60 to-transparent z-20" />
            )}

            {/* Mobile / Multi-Slide Dots Indicator */}
            {validItems.length > 1 && (
              <div className="flex flex-col items-center gap-1.5 mt-2">
                <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
                  {validItems.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      tabIndex={-1}
                      onClick={() => {
                        const el = railRef.current;
                        if (!el) return;
                        const w = el.scrollWidth / validItems.length;
                        el.scrollTo({ left: idx * w, behavior: "smooth" });
                      }}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === activeSlide
                          ? "w-6 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)]"
                          : "w-1.5 bg-white/20 hover:bg-white/40"
                      }`}
                    />
                  ))}
                </div>
                <span className="md:hidden text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-semibold">
                  Swipe cases ({activeSlide + 1} / {validItems.length})
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FULL-PAGE IMMERSIVE COMPARISON LIGHTBOX */}
      {fullscreenIdx !== null && currentModalItem && (
        <div
          className="fixed inset-0 z-[100] bg-[#050507]/96 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 lg:p-8 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-label="Full screen before and after comparison"
        >
          {/* Top Modal Header */}
          <div className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
            <div>
              <div className="text-[11px] uppercase font-bold tracking-widest text-amber-400">
                {serviceTitle} • Proof #{String(fullscreenIdx + 1).padStart(2, "0")}
              </div>
              <h3 className="text-lg sm:text-2xl font-black text-white">
                {currentModalItem.title || "Before vs After Solar Restoration"}
              </h3>
              {currentModalItem.subtitle && (
                <p className="text-xs text-zinc-400 mt-0.5">{currentModalItem.subtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* View Mode Switcher */}
              <div className="flex items-center p-1 rounded-xl bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() => setFullscreenMode("SPLIT")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    fullscreenMode === "SPLIT"
                      ? "bg-amber-400 text-black"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Split Slider</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenMode("SIDE_BY_SIDE")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    fullscreenMode === "SIDE_BY_SIDE"
                      ? "bg-amber-400 text-black"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Side-by-Side</span>
                </button>
              </div>

              {validItems.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFullscreenIdx((prev) =>
                        prev === null ? 0 : (prev - 1 + validItems.length) % validItems.length
                      )
                    }
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white"
                    aria-label="Previous comparison"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFullscreenIdx((prev) =>
                        prev === null ? 0 : (prev + 1) % validItems.length
                      )
                    }
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white"
                    aria-label="Next comparison"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => closeFullscreen()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-red-500/80 border border-white/15 text-xs font-bold text-white transition"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Center Fullscreen Viewer Canvas */}
          <div className="max-w-7xl w-full mx-auto flex-1 flex items-center justify-center py-4 min-h-0">
            {fullscreenMode === "SPLIT" ? (
              <div className="w-full">
                <InteractiveSplitCanvas
                  item={currentModalItem}
                  heightClass="h-[58vh] sm:h-[72vh]"
                  compact={false}
                  showPresets={true}
                />
              </div>
            ) : (
              <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative rounded-2xl overflow-hidden border border-red-500/30 bg-black h-[32vh] md:h-[68vh]">
                  <img
                    src={currentModalItem.beforeImageUrl}
                    alt={currentModalItem.beforeLabel || "Before"}
                    className="w-full h-full object-contain bg-[#08080a]"
                  />
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 border border-red-500/40 text-red-400 text-xs font-black uppercase">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{currentModalItem.beforeLabel || "Before"}</span>
                  </div>
                </div>
                <div className="relative rounded-2xl overflow-hidden border border-emerald-500/30 bg-black h-[32vh] md:h-[68vh]">
                  <img
                    src={currentModalItem.afterImageUrl}
                    alt={currentModalItem.afterLabel || "After"}
                    className="w-full h-full object-contain bg-[#08080a]"
                  />
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 border border-emerald-500/40 text-emerald-400 text-xs font-black uppercase">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{currentModalItem.afterLabel || "After"}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
