"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import { Reveal, ScrollProgressBeam } from "@/components/Reveal";
import {
  Camera,
  Sparkles,
  Play,
  Download,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ArrowRight,
  Film,
  Images,
} from "lucide-react";

interface GalleryItemRecord {
  id: number;
  badge: string;
  mediaUrl: string;
  resourceType: "image" | "video";
}

// Compact varied editorial proportions across 4 desktop columns / 2 mobile columns
const MASONRY_ASPECTS = [
  "aspect-[4/5]",
  "aspect-[16/10]",
  "aspect-square",
  "aspect-[5/4]",
  "aspect-[3/4]",
  "aspect-[4/3]",
];

export default function GalleryPage() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    phone: string;
    name: string;
    role: string;
    email?: string | null;
    address?: string;
  } | null>(null);

  const [items, setItems] = useState<GalleryItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [dragX, setDragX] = useState(0);

  // 1-step mobile & desktop hardware back refs
  const pushedHistoryRef = useRef(false);
  const ignoreNextPopRef = useRef(false);
  const lightboxOpenRef = useRef(false);
  lightboxOpenRef.current = lightboxIdx !== null;

  const gestureRef = useRef<{
    startX: number;
    startY: number;
    lastDx: number;
    axis: "x" | "y" | null;
  }>({ startX: 0, startY: 0, lastDx: 0, axis: null });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) setCurrentUser(parsed);
      }
    } catch {}

    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
          } catch {}
        }
      })
      .catch(() => {});

    fetch("/api/gallery")
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.items)) {
          setItems(data.items);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
  };

  const activeLightboxItem =
    lightboxIdx !== null ? items[lightboxIdx] ?? null : null;

  const openLightbox = useCallback((idx: number) => {
    setLightboxIdx(idx);
  }, []);

  const closeLightbox = useCallback((options?: { skipHistoryBack?: boolean }) => {
    setLightboxIdx(null);
    setDragX(0);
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

  const stepLightbox = useCallback(
    (delta: number) => {
      if (items.length <= 1) return;
      setLightboxIdx((prev) =>
        prev === null ? 0 : (prev + delta + items.length) % items.length
      );
    },
    [items.length]
  );

  // Capture-phase popstate listener for clean 1-step Back closure
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        e.stopImmediatePropagation();
        return;
      }
      if (pushedHistoryRef.current && lightboxOpenRef.current) {
        pushedHistoryRef.current = false;
        e.stopImmediatePropagation();
        setLightboxIdx(null);
        setDragX(0);
      }
    };

    const onHashChange = () => {
      if (
        pushedHistoryRef.current &&
        lightboxOpenRef.current &&
        window.location.hash !== "#gallery-view"
      ) {
        pushedHistoryRef.current = false;
        setLightboxIdx(null);
        setDragX(0);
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
    if (lightboxIdx === null || typeof window === "undefined") return;
    ignoreNextPopRef.current = false;
    if (!pushedHistoryRef.current) {
      const baseUrl = `${window.location.pathname}${window.location.search}`;
      window.history.pushState(
        { ...(window.history.state || {}), ssxGalleryLightbox: true },
        "",
        `${baseUrl}#gallery-view`
      );
      pushedHistoryRef.current = true;
    }
  }, [lightboxIdx !== null]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "ArrowLeft") stepLightbox(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIdx, closeLightbox, stepLightbox]);

  const handleDownload = async (item: GalleryItemRecord) => {
    if (downloadingId === item.id) return;
    setDownloadingId(item.id);

    const extFromUrl = item.mediaUrl.split("?")[0].split(".").pop()?.toLowerCase();
    const validExt =
      extFromUrl && /^[a-z0-9]{2,5}$/.test(extFromUrl)
        ? extFromUrl
        : item.resourceType === "video"
        ? "mp4"
        : "jpg";
    const safeBadge = (item.badge || "field")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const filename = `SolarShineX-${safeBadge}-${item.id}.${validExt}`;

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
      const res = await fetch(item.mediaUrl, { mode: "cors" });
      if (!res.ok) throw new Error("Fetch failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      triggerAnchor(blobUrl, filename);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch {
      const attachmentUrl =
        item.mediaUrl.includes("res.cloudinary.com") &&
        item.mediaUrl.includes("/upload/")
          ? item.mediaUrl.replace("/upload/", "/upload/fl_attachment/")
          : item.mediaUrl;
      triggerAnchor(attachmentUrl, filename);
    } finally {
      setTimeout(
        () => setDownloadingId((cur) => (cur === item.id ? null : cur)),
        600
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col justify-between relative">
      <ScrollProgressBeam />

      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {/* 1. ATMOSPHERIC MINIMAL CINEMA HEADER */}
        <section className="relative w-full py-14 sm:py-20 overflow-hidden">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <video
              src="/videos/solar-aerial.mp4"
              poster="/images/hero/05-solarshinex.jpg"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover object-center filter brightness-[0.32] contrast-[1.18]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/85 via-[#070709]/55 to-[#070709]" />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[260px] rounded-full bg-amber-500/[0.08] blur-[130px] animate-ssx-orb"
          />

          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
            <Reveal variant="up">
              <div className="space-y-3.5">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase bg-black/55 backdrop-blur-md text-amber-300 border border-amber-500/35 shadow-[0_0_25px_rgba(245,158,11,0.2)]">
                  <Camera className="w-3.5 h-3.5 text-amber-400" />
                  <span>Visual Archive</span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-black text-white tracking-tight leading-[1.06]">
                  Precision Solar{" "}
                  <span className="italic gold-gradient-text font-sans">
                    Field Gallery
                  </span>
                </h1>
              </div>
            </Reveal>

            <Reveal variant="up" delay={110}>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-300 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] backdrop-blur-md border border-white/10">
                  <Images className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {items.filter((i) => i.resourceType === "image").length} Photos
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] backdrop-blur-md border border-white/10">
                  <Film className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {items.filter((i) => i.resourceType === "video").length} Videos
                  </span>
                </span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 2. COMPACT EDITORIAL MASONRY PHOTO/VIDEO WALL (4-Col Desktop / 2-Col Mobile) */}
        <section className="pb-20 pt-2 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14 overflow-x-clip">
          {loading ? (
            <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
              {MASONRY_ASPECTS.map((aspect, n) => (
                <div
                  key={n}
                  className={`break-inside-avoid rounded-2xl bg-zinc-900/70 ${aspect} animate-pulse`}
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <Images className="w-10 h-10 text-amber-400/70 mx-auto" />
              <p className="text-sm text-zinc-400">
                Gallery media uploads will appear here shortly.
              </p>
            </div>
          ) : (
            <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
              {items.map((item, idx) => {
                const isDownloading = downloadingId === item.id;
                const aspectClass =
                  item.resourceType === "video"
                    ? "aspect-[16/10]"
                    : MASONRY_ASPECTS[idx % MASONRY_ASPECTS.length];

                return (
                  <Reveal
                    key={item.id}
                    variant="up"
                    delay={(idx % 4) * 70}
                    className="break-inside-avoid"
                  >
                    <figure
                      onClick={() => openLightbox(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openLightbox(idx);
                        }
                      }}
                      aria-label={`Open ${item.badge} media`}
                      className={`group relative w-full ${aspectClass} rounded-xl sm:rounded-2xl overflow-hidden bg-black cursor-pointer ring-1 ring-white/[0.08] hover:ring-amber-400/60 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.9)] transition-all duration-500 ssx-sheen`}
                    >
                      {item.resourceType === "video" ? (
                        <>
                          <video
                            src={item.mediaUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                          />
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition-colors">
                            <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-400/95 text-zinc-950 flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.5)] group-hover:scale-110 transition-transform duration-300">
                              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" />
                            </span>
                          </div>
                        </>
                      ) : (
                        <img
                          src={item.mediaUrl}
                          alt={item.badge || "SolarShineX field work"}
                          className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700 ease-out"
                        />
                      )}

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15 opacity-80 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Minimal Frosted Badge + Compact Download Pill */}
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                        <span className="px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-bold tracking-[0.08em] uppercase bg-black/65 backdrop-blur-xl text-amber-200 border border-white/15 truncate max-w-[78%] shadow">
                          {item.badge}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownload(item);
                          }}
                          aria-label={`Download ${item.badge}`}
                          className="p-1.5 rounded-full bg-black/65 hover:bg-emerald-400 text-zinc-200 hover:text-zinc-950 border border-white/15 backdrop-blur-xl opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200 cursor-pointer shrink-0 shadow"
                        >
                          {isDownloading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Download className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </figure>
                  </Reveal>
                );
              })}
            </div>
          )}

          {/* Minimal Bottom Conversion Strip */}
          <Reveal variant="scale">
            <div className="rounded-3xl bg-gradient-to-br from-[#13131B] to-[#0A0A0E] border border-white/[0.08] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-2xl ssx-sheen">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/25">
                  <Sparkles className="w-3 h-3" />
                  <span>SolarShineX Standard</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  Book Precision Cleaning For Your Roof
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(true)}
                className="btn-luxury-primary px-6 py-3.5 text-xs tracking-wider shrink-0"
              >
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Book Cleaning Now</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
              </button>
            </div>
          </Reveal>
        </section>
      </main>

      <Footer />

      {/* Minimal Fullscreen Lightbox */}
      {activeLightboxItem && lightboxIdx !== null && (
        <div
          onClick={() => closeLightbox()}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3 text-xs sm:text-sm text-zinc-200"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 font-bold text-xs shrink-0">
                {activeLightboxItem.badge}
              </span>
              <span className="text-zinc-400 font-mono text-xs shrink-0">
                {lightboxIdx + 1} / {items.length}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDownload(activeLightboxItem)}
                aria-label="Download media"
                className="px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-400 text-emerald-300 hover:text-zinc-950 border border-emerald-400/35 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                {downloadingId === activeLightboxItem.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download</span>
              </button>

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

          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) {
                gestureRef.current = {
                  startX: t.clientX,
                  startY: t.clientY,
                  lastDx: 0,
                  axis: null,
                };
              }
            }}
            onTouchMove={(e) => {
              const t = e.touches[0];
              if (!t || items.length <= 1) return;
              const g = gestureRef.current;
              const dx = t.clientX - g.startX;
              const dy = t.clientY - g.startY;
              g.lastDx = dx;
              if (g.axis === null && Math.hypot(dx, dy) > 8) {
                g.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
              }
              if (g.axis === "x") {
                setDragX(Math.max(-100, Math.min(100, dx * 0.55)));
              }
            }}
            onTouchEnd={() => {
              const g = gestureRef.current;
              if (g.axis === "x" && Math.abs(g.lastDx) > 36) {
                stepLightbox(g.lastDx < 0 ? 1 : -1);
              }
              gestureRef.current = { startX: 0, startY: 0, lastDx: 0, axis: null };
              setDragX(0);
            }}
            className="relative max-w-5xl mx-auto w-full flex-1 flex items-center justify-center my-3 min-h-0 touch-pan-y select-none overflow-hidden"
          >
            <div
              style={{
                transform: dragX !== 0 ? `translateX(${dragX}px)` : undefined,
              }}
              className={`flex items-center justify-center max-w-full max-h-full ${
                dragX === 0 ? "transition-transform duration-200 ease-out" : ""
              }`}
            >
              {activeLightboxItem.resourceType === "video" ? (
                <video
                  key={activeLightboxItem.mediaUrl}
                  src={activeLightboxItem.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="max-w-full max-h-[78vh] rounded-2xl border border-white/15 bg-black"
                />
              ) : (
                <img
                  key={activeLightboxItem.mediaUrl}
                  src={activeLightboxItem.mediaUrl}
                  alt={activeLightboxItem.badge}
                  draggable={false}
                  className="max-w-full max-h-[78vh] object-contain rounded-2xl border border-white/15 bg-black shadow-2xl pointer-events-none"
                />
              )}
            </div>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous item"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/20 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next item"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/20 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
          <div className="h-2" />
        </div>
      )}

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialService="ONE_TIME_CLEANING"
        initialPrice={999}
        initialCapacity={5}
        currentUser={currentUser}
      />

      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(user));
          } catch {}
          setLoginOpen(false);
        }}
      />
    </div>
  );
}
