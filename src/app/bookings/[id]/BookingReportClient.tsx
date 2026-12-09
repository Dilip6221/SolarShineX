"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Phone,
  UserCheck,
  Droplets,
  Zap,
  ShieldCheck,
  Camera,
  Star,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Activity,
  ExternalLink,
  Printer,
} from "lucide-react";
import { parsePhotoUrls } from "@/lib/cleaningPhotos";

interface CleaningLogItem {
  id: number;
  beforePhotoUrl?: string | null;
  afterPhotoUrl?: string | null;
  waterTdsPpm?: number | null;
  panelsCleaned?: number | null;
  inverterStatus?: string | null;
  generationBeforeKw?: number | null;
  generationAfterKw?: number | null;
  remarks?: string | null;
  rating?: number | null;
  review?: string | null;
  completedAt?: string | null;
}

interface BookingDetail {
  id: number;
  bookingNumber: string;
  customerName: string;
  customerPhone: string;
  serviceAddress: string;
  plantCapacityKw: number;
  serviceType: string;
  status: string;
  paymentStatus: string;
  scheduledDate: string;
  scheduledTimeSlot?: string | null;
  assignedTechnician?: { id: number; name: string; phone?: string | null } | null;
  cleaningLogs?: CleaningLogItem[];
  notes?: string | null;
  createdAt: string;
}

const TIMELINE_STEPS = [
  { key: "PENDING", label: "Requested" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "ASSIGNED", label: "Crew Assigned" },
  { key: "IN_PROGRESS", label: "Cleaning" },
  { key: "COMPLETED", label: "Completed" },
];

export default function BookingReportClient({ id }: { id: string }) {
  const router = useRouter();

  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    id?: number | string;
    phone: string;
    name: string;
    role: string;
  } | null>(null);

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Lightbox state & touch swipe refs
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pushedLightboxHistoryRef = useRef(false);

  // Rating draft
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [savingRating, setSavingRating] = useState(false);

  const fetchBookingDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/my/${id}`, { credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to load inspection report");
      }
      setBooking(data.booking);
    } catch (err: any) {
      setError(err.message || "Failed to load booking details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.phone) setCurrentUser(parsed);
      }
    } catch {}

    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d?.user) {
          setCurrentUser(d.user);
        }
      })
      .catch(() => {});

    fetchBookingDetail();
  }, [id]);

  const log = booking?.cleaningLogs?.[0];
  const beforeImgs = parsePhotoUrls(log?.beforePhotoUrl);
  const afterImgs = parsePhotoUrls(log?.afterPhotoUrl);
  const allGalleryItems = [
    ...beforeImgs.map((url, idx) => ({
      url,
      tag: `Before Cleaning #${idx + 1}`,
      fileName: `${booking?.bookingNumber || "SolarShineX"}-Before-${idx + 1}.jpg`,
      type: "before" as const,
    })),
    ...afterImgs.map((url, idx) => ({
      url,
      tag: `After DM Wash #${idx + 1}`,
      fileName: `${booking?.bookingNumber || "SolarShineX"}-After-${idx + 1}.jpg`,
      type: "after" as const,
    })),
  ];

  // Open Lightbox & push a clean single history state (preserving Next.js router state)
  const openLightbox = useCallback((idx: number) => {
    setLightboxIdx(idx);
    setDragOffsetX(0);
    if (typeof window !== "undefined" && !pushedLightboxHistoryRef.current) {
      window.history.pushState(
        { ...(window.history.state || {}), ssxLightbox: true },
        ""
      );
      pushedLightboxHistoryRef.current = true;
    }
  }, []);

  // Close Lightbox from UI (X, backdrop, Esc, swipe-down)
  const closeLightbox = useCallback(() => {
    setLightboxIdx(null);
    setDragOffsetX(0);
    if (typeof window !== "undefined" && pushedLightboxHistoryRef.current) {
      pushedLightboxHistoryRef.current = false;
      window.history.back();
    }
  }, []);

  // Listen for browser / phone Back button (`popstate`) while Lightbox is open
  useEffect(() => {
    const onPopState = () => {
      if (pushedLightboxHistoryRef.current) {
        pushedLightboxHistoryRef.current = false;
        setLightboxIdx(null);
        setDragOffsetX(0);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Lock background page scrolling whenever Lightbox modal is open
  const isLightboxOpen = lightboxIdx !== null;
  useEffect(() => {
    if (!isLightboxOpen) return;

    const scrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyWidth = document.body.style.width;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.width = prevBodyWidth;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, scrollY);
      requestAnimationFrame(() => {
        document.documentElement.style.scrollBehavior = "";
      });
    };
  }, [isLightboxOpen]);

  // Keyboard navigation: Esc closes Lightbox (or navigates back to /bookings when closed), Arrows slide
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxIdx !== null) {
          e.preventDefault();
          closeLightbox();
        } else if (!bookingOpen && !loginOpen) {
          e.preventDefault();
          router.push("/bookings");
        }
      } else if (lightboxIdx !== null && allGalleryItems.length > 1) {
        if (e.key === "ArrowRight") {
          setLightboxIdx((prev) =>
            prev === null ? null : (prev + 1) % allGalleryItems.length
          );
        } else if (e.key === "ArrowLeft") {
          setLightboxIdx((prev) =>
            prev === null
              ? null
              : (prev - 1 + allGalleryItems.length) % allGalleryItems.length
          );
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, bookingOpen, loginOpen, allGalleryItems.length, closeLightbox, router]);

  // Touch Swipe handlers for mobile sliding
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    setDragOffsetX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) && allGalleryItems.length > 1) {
      setDragOffsetX(dx * 0.45);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length === 0) {
      setDragOffsetX(0);
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    setDragOffsetX(0);

    // Swipe down to close
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) {
      closeLightbox();
      return;
    }

    // Horizontal swipe to slide photos
    if (allGalleryItems.length > 1 && Math.abs(dx) > 45) {
      if (dx < 0) {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % allGalleryItems.length
        );
      } else {
        setLightboxIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + allGalleryItems.length) % allGalleryItems.length
        );
      }
    }
  };

  // Download image reliably (Blob fetch with Cloudinary attachment fallback)
  const handleDownloadImage = async (url: string, filename: string) => {
    setDownloadingUrl(url);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Network error");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      const attachmentUrl = url.includes("/upload/")
        ? url.replace("/upload/", "/upload/fl_attachment/")
        : url;
      const a = document.createElement("a");
      a.href = attachmentUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setDownloadingUrl(null);
    }
  };

  const handleLogout = async () => {
    setCurrentUser(null);
    setBooking(null);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
  };

  const handleRatingSubmit = async () => {
    if (!booking || rating < 1) return;
    setSavingRating(true);
    try {
      const res = await fetch(`/api/bookings/my/${booking.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RATE", rating, review }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit rating");
      await fetchBookingDetail();
    } catch (err: any) {
      setError(err.message || "Could not submit rating");
    } finally {
      setSavingRating(false);
    }
  };

  const activeIdx = booking
    ? Math.max(0, TIMELINE_STEPS.findIndex((s) => s.key === booking.status))
    : 0;

  const hasGenerationGain =
    log?.generationBeforeKw != null &&
    log?.generationAfterKw != null &&
    log.generationBeforeKw > 0;
  const gainPct = hasGenerationGain
    ? Math.round(
        ((log!.generationAfterKw! - log!.generationBeforeKw!) /
          log!.generationBeforeKw!) *
          100
      )
    : null;

  return (
    <main className="min-h-screen flex flex-col bg-[#070709] text-zinc-100">
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <section className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-6">
        {/* Top Back Navigation Bar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link
            href="/bookings"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My Bookings</span>
          </Link>

          {booking && (
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-zinc-200 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" />
                <span>Print / PDF Report</span>
              </button>
              <span className="font-mono text-xs font-bold text-amber-300 bg-amber-400/10 px-3 py-1.5 rounded-full border border-amber-400/25">
                {booking.bookingNumber}
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
            <span className="text-xs">Loading site inspection report...</span>
          </div>
        ) : error || !booking ? (
          <div className="p-8 sm:p-12 rounded-3xl bg-[#0D0D12] border border-white/[0.08] text-center space-y-4">
            <AlertCircle className="w-9 h-9 text-red-400 mx-auto" />
            <h2 className="text-lg font-bold text-white">Report Unavailable</h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
              {error || "Please log in with your registered mobile number to view this report."}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="btn-luxury-primary text-xs px-5 py-2.5"
                >
                  Login with Mobile OTP
                </button>
              )}
              <Link
                href="/bookings"
                className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold border border-white/[0.08] transition"
              >
                Go to My Bookings
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* UNIFIED EXECUTIVE INSPECTION CERTIFICATE */}
            <div className="rounded-[28px] bg-gradient-to-b from-[#111118] via-[#0C0C11] to-[#0A0A0D] border border-white/[0.09] shadow-[0_28px_90px_rgba(0,0,0,0.85)] overflow-hidden relative">
              {/* Top Champagne-Gold Hairline */}
              <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
              <div className="absolute -top-28 -right-28 w-72 h-72 bg-amber-500/[0.08] rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-28 -left-28 w-72 h-72 bg-emerald-500/[0.05] rounded-full blur-3xl pointer-events-none" />

              <div className="p-6 sm:p-8 space-y-6 relative z-10">
                {/* Title & Status */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified Cleaning Report</span>
                      </span>
                      <span className="text-xs font-semibold text-zinc-300 bg-white/[0.05] px-3 py-1 rounded-full border border-white/[0.08]">
                        {booking.plantCapacityKw} kW Plant
                      </span>
                    </div>
                    <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
                      {booking.serviceType.replace(/_/g, " ")}
                    </h1>
                  </div>

                  <span
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                      booking.status === "COMPLETED"
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : booking.status === "CANCELLED"
                        ? "bg-red-500/15 text-red-400 border-red-500/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    {booking.status.replace(/_/g, " ")}
                  </span>
                </div>

                {/* Timeline */}
                {booking.status !== "CANCELLED" && (
                  <div className="grid grid-cols-5 gap-2">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const done = idx <= activeIdx;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              done
                                ? booking.status === "COMPLETED"
                                  ? "bg-emerald-400"
                                  : "bg-amber-400"
                                : "bg-white/[0.08]"
                            }`}
                          />
                          <div
                            className={`text-[10px] sm:text-xs font-medium truncate ${
                              done ? "text-zinc-200" : "text-zinc-600"
                            }`}
                          >
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Visit / Address / Technician Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.07] space-y-1">
                    <div className="text-zinc-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Scheduled Visit</span>
                    </div>
                    <div className="font-semibold text-white">
                      {new Date(booking.scheduledDate).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                    <div className="text-[11px] text-amber-300/90">
                      {booking.scheduledTimeSlot || "Morning"}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.07] space-y-1">
                    <div className="text-zinc-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      <span>Installation Address</span>
                    </div>
                    <div className="font-medium text-zinc-200 leading-relaxed">
                      {booking.serviceAddress}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.07] space-y-1 flex flex-col justify-between">
                    <div className="text-zinc-500 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Assigned Technician</span>
                    </div>
                    {booking.assignedTechnician ? (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div>
                          <div className="font-semibold text-white">
                            {booking.assignedTechnician.name}
                          </div>
                          {booking.status !== "COMPLETED" &&
                          booking.status !== "CANCELLED" &&
                          booking.assignedTechnician.phone ? (
                            <div className="text-[11px] font-mono text-zinc-400">
                              {booking.assignedTechnician.phone}
                            </div>
                          ) : (
                            <div className="text-[11px] text-emerald-400/80">
                              {booking.status === "COMPLETED" ? "Service Completed" : "Closed"}
                            </div>
                          )}
                        </div>
                        {booking.status !== "COMPLETED" &&
                          booking.status !== "CANCELLED" &&
                          booking.assignedTechnician.phone && (
                            <a
                              href={`tel:${booking.assignedTechnician.phone.replace(/\s+/g, "")}`}
                              className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500 hover:text-black transition"
                              title="Call Technician"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                      </div>
                    ) : (
                      <div className="text-[11px] text-zinc-500 italic pt-1">
                        Crew assignment pending
                      </div>
                    )}
                  </div>
                </div>

                {/* Integrated Performance & Water Telemetry */}
                {log && (
                  <div className="pt-2 border-t border-white/[0.06] space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="p-4 rounded-2xl bg-emerald-500/[0.05] border border-emerald-500/25 space-y-1">
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                          <Droplets className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Water TDS</span>
                        </div>
                        <div className="text-xl sm:text-2xl font-black text-white">
                          {log.waterTdsPpm != null ? `${log.waterTdsPpm} PPM` : "—"}
                        </div>
                        <div className="text-[11px] font-medium text-emerald-400">
                          {log.waterTdsPpm != null
                            ? log.waterTdsPpm < 100
                              ? "Pure DM Standard (<100)"
                              : "Above DM Standard"
                            : "Pending"}
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.07] space-y-1">
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Panels Cleaned</span>
                        </div>
                        <div className="text-xl sm:text-2xl font-black text-white">
                          {log.panelsCleaned != null ? log.panelsCleaned : "—"}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {booking.plantCapacityKw} kW Solar Array
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.07] space-y-1">
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5 text-sky-400" />
                          <span>Inverter Health</span>
                        </div>
                        <div
                          className={`text-xl sm:text-2xl font-black ${
                            log.inverterStatus === "OK"
                              ? "text-emerald-400"
                              : log.inverterStatus === "Warning"
                              ? "text-amber-400"
                              : "text-red-400"
                          }`}
                        >
                          {log.inverterStatus || "OK"}
                        </div>
                        <div className="text-[11px] text-zinc-500">String &amp; DC Check</div>
                      </div>

                      <div className="p-4 rounded-2xl bg-amber-500/[0.04] border border-amber-500/20 space-y-1">
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-amber-400" />
                          <span>Output Boost</span>
                        </div>
                        <div className="text-lg sm:text-xl font-black text-white">
                          {log.generationBeforeKw != null && log.generationAfterKw != null ? (
                            <>
                              {log.generationBeforeKw} →{" "}
                              <span className="text-amber-300">{log.generationAfterKw} kW</span>
                            </>
                          ) : (
                            "—"
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-amber-400">
                          {gainPct !== null
                            ? `${gainPct >= 0 ? "+" : ""}${gainPct}% Measured Gain`
                            : "Power telemetry"}
                        </div>
                      </div>
                    </div>

                    {log.remarks && (
                      <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-start gap-3">
                        <div className="w-1 self-stretch rounded-full bg-amber-400/70 shrink-0" />
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                            Technician Field Observations
                          </div>
                          <p className="text-xs sm:text-sm text-zinc-200 italic leading-relaxed">
                            &ldquo;{log.remarks}&rdquo;
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* SIDE-BY-SIDE BEFORE & AFTER PHOTO SHOWCASE */}
            <div className="rounded-[28px] bg-[#0B0B10] border border-white/[0.09] p-5 sm:p-7 space-y-5 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white">
                      Site Inspection Photo Gallery
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Tap any image to zoom &amp; swipe, or download directly
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-zinc-300 bg-white/[0.04] px-3 py-1 rounded-full border border-white/[0.08]">
                  {allGalleryItems.length} Photo{allGalleryItems.length === 1 ? "" : "s"}
                </span>
              </div>

              {allGalleryItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No site photos uploaded yet for this visit.
                </div>
              ) : (
                <div
                  className={`grid grid-cols-1 ${
                    beforeImgs.length > 0 && afterImgs.length > 0
                      ? "md:grid-cols-2"
                      : ""
                  } gap-6`}
                >
                  {/* Before Cleaning Column */}
                  {beforeImgs.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                          Before Cleaning ({beforeImgs.length})
                        </h3>
                      </div>
                      <div
                        className={`grid gap-3 ${
                          beforeImgs.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                        }`}
                      >
                        {beforeImgs.map((url, idx) => {
                          const fileName = `${booking.bookingNumber}-Before-${idx + 1}.jpg`;
                          return (
                            <div
                              key={`${url}-${idx}`}
                              onClick={() => openLightbox(idx)}
                              className="group relative rounded-2xl overflow-hidden border border-white/[0.1] h-56 sm:h-64 bg-black cursor-pointer"
                            >
                              <img
                                src={url}
                                alt={`Before cleaning ${idx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                                <span className="px-2.5 py-1 rounded-lg bg-black/80 border border-white/10 text-[11px] font-bold text-zinc-200">
                                  Before #{idx + 1}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDownloadImage(url, fileName);
                                    }}
                                    className="w-8 h-8 rounded-full bg-black/70 hover:bg-amber-400 text-white hover:text-zinc-950 border border-white/15 flex items-center justify-center transition cursor-pointer"
                                    title="Download Photo"
                                  >
                                    {downloadingUrl === url ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center">
                                    <Maximize2 className="w-3.5 h-3.5" />
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* After DM Wash Column */}
                  {afterImgs.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          After DM Wash ({afterImgs.length})
                        </h3>
                      </div>
                      <div
                        className={`grid gap-3 ${
                          afterImgs.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                        }`}
                      >
                        {afterImgs.map((url, idx) => {
                          const fileName = `${booking.bookingNumber}-After-${idx + 1}.jpg`;
                          return (
                            <div
                              key={`${url}-${idx}`}
                              onClick={() => openLightbox(beforeImgs.length + idx)}
                              className="group relative rounded-2xl overflow-hidden border border-emerald-500/35 h-56 sm:h-64 bg-black cursor-pointer"
                            >
                              <img
                                src={url}
                                alt={`After cleaning ${idx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/90 text-[11px] font-bold text-black">
                                  After #{idx + 1}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDownloadImage(url, fileName);
                                    }}
                                    className="w-8 h-8 rounded-full bg-black/70 hover:bg-emerald-400 text-white hover:text-zinc-950 border border-white/15 flex items-center justify-center transition cursor-pointer"
                                    title="Download Photo"
                                  >
                                    {downloadingUrl === url ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center">
                                    <Maximize2 className="w-3.5 h-3.5" />
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Rating Card for Completed Jobs */}
            {booking.status === "COMPLETED" && (
              <div className="rounded-[28px] bg-[#0B0B10] border border-white/[0.09] p-5 sm:p-6">
                {log?.rating ? (
                  <div className="flex items-center justify-between flex-wrap gap-3 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 text-amber-400 font-bold">
                      <span>Your Rating:</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= (log.rating || 0)
                                ? "fill-amber-400 text-amber-400"
                                : "text-zinc-600"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {log.review && (
                      <span className="text-zinc-300 italic">&ldquo;{log.review}&rdquo;</span>
                    )}
                    {process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() ? (
                      <a
                        href={process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-bold transition"
                      >
                        <span>Share on Google Reviews</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-400/85">
                        Saved to Verified Reviews
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-sm font-bold text-white">
                        Rate this cleaning experience
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setRating(n)}
                            className="p-1 cursor-pointer transition hover:scale-110"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                n <= rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-zinc-600 hover:text-amber-300"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    {rating > 0 && (
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          placeholder="Write a quick review (optional)"
                          value={review}
                          onChange={(e) => setReview(e.target.value)}
                          className="flex-1 px-4 py-2.5 rounded-xl bg-black/40 border border-white/[0.08] text-base sm:text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          disabled={savingRating}
                          onClick={handleRatingSubmit}
                          className="px-5 py-2.5 rounded-xl bg-amber-400 text-zinc-950 text-xs font-bold hover:bg-amber-300 transition cursor-pointer disabled:opacity-50"
                        >
                          {savingRating ? "Submitting..." : "Submit Rating"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* INTERACTIVE LIGHTBOX (Touch Swipe + Download + Esc + Scroll Lock + Clean Mobile Back) */}
      {lightboxIdx !== null && allGalleryItems[lightboxIdx] && (
        <div
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex flex-col items-center justify-center p-4 overscroll-none touch-none animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl flex flex-col gap-3"
          >
            {/* Top Controls: Tag + Download + Close (NO Original button) */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                  allGalleryItems[lightboxIdx].type === "after"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "bg-white/10 text-zinc-200 border border-white/15"
                }`}
              >
                {allGalleryItems[lightboxIdx].tag} ({lightboxIdx + 1} /{" "}
                {allGalleryItems.length})
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadImage(
                      allGalleryItems[lightboxIdx].url,
                      allGalleryItems[lightboxIdx].fileName
                    )
                  }
                  disabled={downloadingUrl === allGalleryItems[lightboxIdx].url}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {downloadingUrl === allGalleryItems[lightboxIdx].url ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Download</span>
                </button>

                <button
                  type="button"
                  onClick={closeLightbox}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition"
                  title="Close (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Swipeable Image Stage */}
            <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10 flex items-center justify-center max-h-[75vh] select-none">
              <img
                src={allGalleryItems[lightboxIdx].url}
                alt={allGalleryItems[lightboxIdx].tag}
                draggable={false}
                style={{
                  transform: `translateX(${dragOffsetX}px)`,
                  transition: dragOffsetX === 0 ? "transform 0.2s ease-out" : "none",
                }}
                className="max-h-[75vh] w-auto object-contain"
              />

              {allGalleryItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx - 1 + allGalleryItems.length) % allGalleryItems.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-black text-white border border-white/15 flex items-center justify-center cursor-pointer transition"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((lightboxIdx + 1) % allGalleryItems.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-black text-white border border-white/15 flex items-center justify-center cursor-pointer transition"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom Dot Indicators & Mobile Hint */}
            {allGalleryItems.length > 1 && (
              <div className="flex flex-col items-center gap-1.5 pt-1">
                <div className="flex items-center gap-1.5">
                  {allGalleryItems.map((item, i) => (
                    <button
                      key={`${item.url}-${i}`}
                      type="button"
                      onClick={() => setLightboxIdx(i)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        i === lightboxIdx
                          ? "w-6 bg-amber-400"
                          : "w-1.5 bg-white/25 hover:bg-white/50"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-zinc-500 sm:hidden">
                  Swipe left/right to slide • Swipe down or Back to close
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <Footer />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        currentUser={currentUser}
      />

      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          fetchBookingDetail();
        }}
      />
    </main>
  );
}
