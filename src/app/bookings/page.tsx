"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import { Reveal, ScrollProgressBeam } from "@/components/Reveal";
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  UserCheck,
  CheckCircle2,
  Droplets,
  Star,
  Loader2,
  AlertCircle,
  RefreshCw,
  X,
  Camera,
  Sparkles,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { BOOKING_TIME_SLOTS, MAX_BOOKINGS_PER_SLOT, isSlotPastForDate } from "@/lib/slots";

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
}

interface CustomerBooking {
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
  createdAt: string;
}

const TIMELINE_STEPS = [
  { key: "PENDING", label: "Requested" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "ASSIGNED", label: "Crew Assigned" },
  { key: "IN_PROGRESS", label: "Cleaning" },
  { key: "COMPLETED", label: "Completed" },
];

function getStepIndex(status: string) {
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

export default function MyBookingsPage() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    id?: number | string;
    phone: string;
    name: string;
    role: string;
  } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<CustomerBooking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState(BOOKING_TIME_SLOTS[0].label);
  const [slotCounts, setSlotCounts] = useState<Record<string, Record<string, number>>>({});
  const [maxPerSlot, setMaxPerSlot] = useState(MAX_BOOKINGS_PER_SLOT);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [availableDays, setAvailableDays] = useState<{ dateStr: string; label: string }[]>([]);

  // Rating state per bookingId
  const [ratingDrafts, setRatingDrafts] = useState<Record<number, { rating: number; review: string }>>({});
  const [ratingSavingId, setRatingSavingId] = useState<number | null>(null);

  // Lock background page scrolling when Reschedule modal is open
  useEffect(() => {
    if (!rescheduleTarget) return;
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
  }, [rescheduleTarget]);

  useEffect(() => {
    const days: { dateStr: string; label: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 20; i++) {
      const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dateNum = String(d.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${dateNum}`;
      const label =
        i === 0
          ? `Today (${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })})`
          : i === 1
          ? `Tomorrow (${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })})`
          : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      days.push({ dateStr, label });
    }
    setAvailableDays(days);
  }, []);

  const fetchMyBookings = async () => {
    setLoading(true);
    setActionError(null);
    try {
      const res = await fetch("/api/bookings/my", { credentials: "include" });
      if (res.status === 401) {
        setBookings([]);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (data?.bookings) {
        setBookings(data.bookings);
      }
    } catch (err) {
      console.error("Failed to fetch my bookings:", err);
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
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
          } catch {}
          fetchMyBookings();
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false))
      .finally(() => setAuthChecked(true));
  }, []);

  const handleLogout = async () => {
    setCurrentUser(null);
    setBookings([]);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
  };

  const handleCancelBooking = async (b: CustomerBooking) => {
    if (!confirm(`Cancel booking ${b.bookingNumber}?`)) return;
    setActionError(null);
    setSubmittingAction(true);
    try {
      const res = await fetch(`/api/bookings/my/${b.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to cancel booking");
      await fetchMyBookings();
    } catch (err: any) {
      setActionError(err.message || "Could not cancel booking");
    } finally {
      setSubmittingAction(false);
    }
  };

  const openReschedule = (b: CustomerBooking) => {
    setRescheduleTarget(b);
    const firstDay = availableDays[0]?.dateStr || "";
    setRescheduleDate(firstDay);
    setRescheduleSlot(
      BOOKING_TIME_SLOTS.find((s) => !isSlotPastForDate(firstDay, s.label))?.label ||
        BOOKING_TIME_SLOTS[0].label
    );
    setActionError(null);
    fetch("/api/bookings/availability")
      .then((r) => r.json())
      .then((d) => {
        if (d?.slotCounts) {
          setSlotCounts(d.slotCounts);
          setMaxPerSlot(d.maxPerSlot || MAX_BOOKINGS_PER_SLOT);
        }
      })
      .catch(() => {});
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setSubmittingAction(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/bookings/my/${rescheduleTarget.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RESCHEDULE",
          scheduledDate: rescheduleDate,
          scheduledTimeSlot: rescheduleSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reschedule");
      setRescheduleTarget(null);
      await fetchMyBookings();
    } catch (err: any) {
      setActionError(err.message || "Reschedule failed");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleSubmitRating = async (bookingId: number) => {
    const draft = ratingDrafts[bookingId];
    if (!draft?.rating) return;
    setRatingSavingId(bookingId);
    setActionError(null);
    try {
      const res = await fetch(`/api/bookings/my/${bookingId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RATE",
          rating: draft.rating,
          review: draft.review,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit rating");
      await fetchMyBookings();
    } catch (err: any) {
      setActionError(err.message || "Could not submit rating");
    } finally {
      setRatingSavingId(null);
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-[#08080A] text-zinc-100 relative">
      <ScrollProgressBeam />
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <section className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-6">
        {/* Header */}
        <Reveal variant="up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            My Bookings
          </h1>

          <div className="flex items-center gap-2.5">
            {currentUser && (
              <button
                type="button"
                onClick={fetchMyBookings}
                className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 hover:text-white transition cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-amber-400" : ""}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="btn-luxury-primary text-xs px-4 py-2.5"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>New Booking</span>
            </button>
          </div>
        </div>
        </Reveal>

        {actionError && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Unauthenticated State */}
        {authChecked && !currentUser ? (
          <div className="p-8 sm:p-12 rounded-3xl bg-[#0D0D12] border border-white/[0.08] text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center mx-auto">
              <Calendar className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-white">Login to View Your Bookings</h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
              Verify your mobile number with instant OTP to track your scheduled solar cleanings, technician arrival, and water TDS proof reports.
            </p>
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="btn-luxury-primary text-xs px-6 py-3"
            >
              Login with Mobile OTP
            </button>
          </div>
        ) : loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            <span className="text-xs">Loading your solar cleaning history...</span>
          </div>
        ) : (
          <>
            {bookings.length === 0 ? (
              <div className="p-10 rounded-3xl bg-[#0D0D12] border border-white/[0.08] text-center space-y-3">
                <Sparkles className="w-8 h-8 text-amber-400/60 mx-auto" />
                <h3 className="text-base font-bold text-white">No bookings found</h3>
                <p className="text-xs text-zinc-400">
                  Book your first robotic soft-water solar panel cleaning to boost generation by up to 30%.
                </p>
                <button
                  type="button"
                  onClick={() => setBookingOpen(true)}
                  className="btn-luxury-primary text-xs px-5 py-2.5"
                >
                  Schedule Cleaning Now
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {bookings.map((b) => {
                  const log = b.cleaningLogs?.[0];
                  const activeIdx = getStepIndex(b.status);
                  const canReschedule = ["PENDING", "CONFIRMED", "ASSIGNED"].includes(b.status);
                  const canCancel = ["PENDING", "CONFIRMED"].includes(b.status);
                  const draft = ratingDrafts[b.id] || { rating: 0, review: "" };

                  return (
                    <div
                      key={b.id}
                      className="rounded-3xl bg-[#0D0D12] border border-white/[0.08] p-5 sm:p-6 space-y-5 shadow-[0_12px_40px_rgba(0,0,0,0.6)]"
                    >
                      {/* Top Header */}
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/[0.06]">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-lg border border-amber-400/20">
                              {b.bookingNumber}
                            </span>
                            <span className="text-xs font-semibold text-zinc-300 bg-white/[0.04] px-2.5 py-0.5 rounded-lg border border-white/[0.07]">
                              {b.plantCapacityKw} kW Plant
                            </span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-white">
                            {b.serviceType.replace(/_/g, " ")}
                          </h3>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                            b.status === "COMPLETED"
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                              : b.status === "CANCELLED"
                              ? "bg-red-500/15 text-red-400 border-red-500/30"
                              : b.status === "IN_PROGRESS"
                              ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                              : b.status === "ASSIGNED"
                              ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                              : "bg-white/[0.05] text-zinc-300 border-white/15"
                          }`}
                        >
                          {b.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      {/* Live Progress Stepper */}
                      {b.status !== "CANCELLED" && (
                        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                          {TIMELINE_STEPS.map((step, idx) => {
                            const done = idx <= activeIdx;
                            return (
                              <div key={step.key} className="space-y-1.5">
                                <div
                                  className={`h-1.5 rounded-full transition-all ${
                                    done
                                      ? b.status === "COMPLETED"
                                        ? "bg-emerald-400"
                                        : "bg-amber-400"
                                      : "bg-white/[0.07]"
                                  }`}
                                />
                                <div
                                  className={`text-[10px] font-medium truncate ${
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

                      {/* Slot, Address & Assigned Tech */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                          <div className="text-zinc-500 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Scheduled Slot</span>
                          </div>
                          <div className="font-semibold text-white">
                            {new Date(b.scheduledDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          <div className="text-[11px] text-amber-300/90">
                            {b.scheduledTimeSlot || "Morning"}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                          <div className="text-zinc-500 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-amber-400" />
                            <span>Site Address</span>
                          </div>
                          <div className="font-medium text-zinc-200 line-clamp-2">
                            {b.serviceAddress}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-1 flex flex-col justify-between">
                          <div className="text-zinc-500 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Assigned Technician</span>
                          </div>
                          {b.assignedTechnician ? (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div>
                                <div className="font-semibold text-white">
                                  {b.assignedTechnician.name}
                                </div>
                                {b.status !== "COMPLETED" &&
                                b.status !== "CANCELLED" &&
                                b.assignedTechnician.phone ? (
                                  <div className="text-[11px] font-mono text-zinc-400">
                                    {b.assignedTechnician.phone}
                                  </div>
                                ) : (
                                  <div className="text-[11px] text-emerald-400/80">
                                    {b.status === "COMPLETED" ? "Service Completed" : "Closed"}
                                  </div>
                                )}
                              </div>
                              {b.status !== "COMPLETED" &&
                                b.status !== "CANCELLED" &&
                                b.assignedTechnician.phone && (
                                  <a
                                    href={`tel:${b.assignedTechnician.phone.replace(/\s+/g, "")}`}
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

                      {/* Inspection Report & Site Photos Link (Full Telemetry + Photos on Dedicated Page) */}
                      {log &&
                        (log.beforePhotoUrl ||
                          log.afterPhotoUrl ||
                          log.waterTdsPpm != null ||
                          log.panelsCleaned != null ||
                          log.remarks) && (
                          <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
                            <span className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
                              <Droplets className="w-3.5 h-3.5" />
                              <span>Site Inspection &amp; TDS Report Ready</span>
                            </span>

                            <Link
                              href={`/bookings/${b.id}`}
                              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-400 text-emerald-300 hover:text-zinc-950 border border-emerald-500/30 text-xs font-bold transition"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>View Full Report &amp; Photos</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        )}

                      {/* Rating Section for Completed Bookings */}
                      {b.status === "COMPLETED" && (
                        <div className="pt-2 border-t border-white/[0.06]">
                          {log?.rating ? (
                            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                              <div className="flex items-center gap-1.5 text-amber-400 font-semibold">
                                <span>Your Rating:</span>
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      className={`w-3.5 h-3.5 ${
                                        n <= (log.rating || 0)
                                          ? "fill-amber-400 text-amber-400"
                                          : "text-zinc-600"
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              {log.review && (
                                <span className="text-zinc-400 italic">&ldquo;{log.review}&rdquo;</span>
                              )}
                              {process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() ? (
                                <a
                                  href={process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-[11px] font-bold transition"
                                >
                                  <span>Share on Google</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-[10px] font-semibold text-emerald-400/80">
                                  Saved to Verified Reviews
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-2.5 bg-white/[0.02] p-3.5 rounded-2xl border border-white/[0.06]">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <span className="text-xs font-semibold text-white">
                                  Rate this cleaning experience
                                </span>
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() =>
                                        setRatingDrafts((prev) => ({
                                          ...prev,
                                          [b.id]: { rating: n, review: prev[b.id]?.review || "" },
                                        }))
                                      }
                                      className="p-1 cursor-pointer transition hover:scale-110"
                                    >
                                      <Star
                                        className={`w-5 h-5 ${
                                          n <= draft.rating
                                            ? "fill-amber-400 text-amber-400"
                                            : "text-zinc-600 hover:text-amber-300"
                                        }`}
                                      />
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {draft.rating > 0 && (
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    placeholder="Write a quick review (optional)"
                                    value={draft.review}
                                    onChange={(e) =>
                                      setRatingDrafts((prev) => ({
                                        ...prev,
                                        [b.id]: { rating: draft.rating, review: e.target.value },
                                      }))
                                    }
                                    className="flex-1 px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-base sm:text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                                  />
                                  <button
                                    type="button"
                                    disabled={ratingSavingId === b.id}
                                    onClick={() => handleSubmitRating(b.id)}
                                    className="px-4 py-2 rounded-xl bg-amber-400 text-zinc-950 text-xs font-bold hover:bg-amber-300 transition cursor-pointer disabled:opacity-50"
                                  >
                                    {ratingSavingId === b.id ? "Submitting..." : "Submit Rating"}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Bottom Self-Service Buttons */}
                      {(canReschedule || canCancel) && (
                        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.06]">
                          {canCancel && (
                            <button
                              type="button"
                              disabled={submittingAction}
                              onClick={() => handleCancelBooking(b)}
                              className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold transition cursor-pointer"
                            >
                              Cancel Booking
                            </button>
                          )}
                          {canReschedule && (
                            <button
                              type="button"
                              onClick={() => openReschedule(b)}
                              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white border border-white/[0.1] text-xs font-semibold transition cursor-pointer"
                            >
                              Reschedule Slot
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          onClick={() => setRescheduleTarget(null)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xl p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0A0A0D] border-t sm:border border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Reschedule Visit</h3>
                <p className="text-xs text-zinc-400 font-mono">{rescheduleTarget.bookingNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="w-8 h-8 rounded-full bg-white/[0.06] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReschedule} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Choose New Date (Next 20 Days)
                </label>
                <select
                  value={rescheduleDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setRescheduleDate(nextDate);
                    if (isSlotPastForDate(nextDate, rescheduleSlot)) {
                      const open = BOOKING_TIME_SLOTS.find(
                        (s) =>
                          !isSlotPastForDate(nextDate, s.label) &&
                          (slotCounts[nextDate]?.[s.label] || 0) < maxPerSlot
                      );
                      if (open) setRescheduleSlot(open.label);
                    }
                  }}
                  className="w-full h-11 px-3.5 rounded-2xl bg-[#121217] border border-white/[0.08] text-base sm:text-sm text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {availableDays.map((d) => (
                    <option key={d.dateStr} value={d.dateStr}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Available Time Slots
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {BOOKING_TIME_SLOTS.map((slot) => {
                    const past = isSlotPastForDate(rescheduleDate, slot.label);
                    const booked = slotCounts[rescheduleDate]?.[slot.label] || 0;
                    const full = booked >= maxPerSlot;
                    const disabled = past || full;
                    const selected = !disabled && rescheduleSlot === slot.label;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && setRescheduleSlot(slot.label)}
                        className={`py-2.5 px-2 rounded-2xl border text-center transition ${
                          disabled
                            ? "opacity-40 cursor-not-allowed bg-white/[0.01] border-white/[0.04]"
                            : selected
                            ? "bg-amber-400/15 border-amber-400 text-white cursor-pointer"
                            : "bg-white/[0.02] border-white/[0.07] text-zinc-400 hover:border-white/20 cursor-pointer"
                        }`}
                      >
                        <div className="text-xs font-semibold">{slot.title}</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          {past ? "Passed" : full ? "Full" : slot.shortTime}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingAction}
                className="w-full h-11 rounded-2xl bg-amber-400 text-zinc-950 text-xs font-bold hover:bg-amber-300 transition cursor-pointer disabled:opacity-50"
              >
                {submittingAction ? "Updating Slot..." : "Confirm Reschedule"}
              </button>
            </form>
          </div>
        </div>
      )}

      <Footer />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => {
          setBookingOpen(false);
          if (currentUser) fetchMyBookings();
        }}
        currentUser={currentUser}
      />

      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          fetchMyBookings();
        }}
      />
    </main>
  );
}
