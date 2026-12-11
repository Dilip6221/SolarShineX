"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  X,
  Calendar,
  MapPin,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sun,
  SunMedium,
  Sunset,
  ChevronDown,
  Plus,
  Minus,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import { getCurrentLocationAddress } from "@/lib/geolocation";
import { buildWhatsAppUrl } from "@/lib/siteConfig";
import {
  BOOKING_TIME_SLOTS,
  MAX_BOOKINGS_PER_SLOT,
  isSlotPastForDate,
} from "@/lib/slots";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCapacity?: number;
  initialService?: string;
  initialPrice?: number;
  currentUser?: {
    name?: string;
    phone?: string;
    address?: string;
    role?: string;
  } | null;
}

interface AvailableDay {
  dateStr: string; // "YYYY-MM-DD"
  dayName: string; // "Today", "Tomorrow", "Thu"...
  dayOfWeek: string; // "Thu"
  dateNum: string; // "01"
  month: string; // "Dec"
  fullLabel: string;
}

const TIME_SLOTS = [
  { ...BOOKING_TIME_SLOTS[0], icon: Sun },
  { ...BOOKING_TIME_SLOTS[1], icon: SunMedium },
  { ...BOOKING_TIME_SLOTS[2], icon: Sunset },
];

const QUICK_CAPACITIES = [3, 5, 7, 10, 15];

export default function BookingModal({
  isOpen,
  onClose,
  initialCapacity = 5,
  initialService = "ONE_TIME_CLEANING",
  initialPrice = 999,
  currentUser,
}: BookingModalProps) {
  // Lock background webpage scrolling when modal is open (bulletproof mobile + desktop)
  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen]);

  // Generate strictly the next 20 days starting from Today (Local time)
  const [availableDays, setAvailableDays] = useState<AvailableDay[]>([]);
  const dateScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const days: AvailableDay[] = [];
    const dayNamesShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNamesShort = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const now = new Date();

    for (let i = 0; i < 20; i++) {
      const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dateNum = String(d.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${dateNum}`;
      const dayName = i === 0 ? "Today" : i === 1 ? "Tomorrow" : dayNamesShort[d.getDay()];
      const fullLabel = d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      days.push({
        dateStr,
        dayName,
        dayOfWeek: dayNamesShort[d.getDay()],
        dateNum,
        month: monthNamesShort[d.getMonth()],
        fullLabel,
      });
    }

    setAvailableDays(days);
  }, []);

  const [rawPhone, setRawPhone] = useState("");
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    serviceAddress: "",
    plantCapacityKw: initialCapacity,
    serviceType: initialService,
    scheduledDate: "",
    scheduledTimeSlot: "Morning (07:00 AM - 11:00 AM)",
    notes: "",
  });

  const [dynamicServices, setDynamicServices] = useState<{ id: number; title: string }[]>([]);
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false);
  const [slotCounts, setSlotCounts] = useState<Record<string, Record<string, number>>>({});
  const [maxPerSlot, setMaxPerSlot] = useState<number>(MAX_BOOKINGS_PER_SLOT);

  const isSlotUnavailable = (
    dateStr: string,
    slotLabel: string,
    countsMap: Record<string, Record<string, number>> = slotCounts,
    limit: number = maxPerSlot
  ) => {
    if (!dateStr) return false;
    if (isSlotPastForDate(dateStr, slotLabel)) return true;
    const booked = countsMap[dateStr]?.[slotLabel] || 0;
    return booked >= limit;
  };

  const getFirstOpenSlotForDate = (
    dateStr: string,
    countsMap: Record<string, Record<string, number>> = slotCounts,
    limit: number = maxPerSlot
  ) => {
    return TIME_SLOTS.find((s) => !isSlotUnavailable(dateStr, s.label, countsMap, limit))?.label || null;
  };

  // Fetch dynamic services catalog
  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => {
        if (d?.services && Array.isArray(d.services)) {
          setDynamicServices(d.services.map((s: any) => ({ id: s.id, title: s.title })));
        }
      })
      .catch(() => {});
  }, []);

  // Helper to get active user session
  const getActiveUserSession = () => {
    if (currentUser?.name || currentUser?.phone) {
      return currentUser;
    }
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name || parsed?.phone) return parsed;
      }
    } catch {}
    return null;
  };

  // Fresh reset, auto-fill & live slot availability when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const session = getActiveUserSession();
    // Pick first available day & slot immediately (client cutoff check)
    let pickedDate = availableDays[0]?.dateStr || "";
    let pickedSlot = TIME_SLOTS[0].label;

    for (const day of availableDays) {
      const openSlot = getFirstOpenSlotForDate(day.dateStr, {}, MAX_BOOKINGS_PER_SLOT);
      if (openSlot) {
        pickedDate = day.dateStr;
        pickedSlot = openSlot;
        break;
      }
    }

    if (session) {
      const clean = session.phone ? session.phone.replace(/\D/g, "").slice(-10) : "";
      setFormData({
        customerName: session.name || "",
        customerPhone: clean ? `+91 ${clean}` : "",
        serviceAddress: session.address || "",
        plantCapacityKw: initialCapacity,
        serviceType: initialService,
        scheduledDate: pickedDate,
        scheduledTimeSlot: pickedSlot,
        notes: "",
      });
      setRawPhone(clean);
    } else {
      setFormData({
        customerName: "",
        customerPhone: "",
        serviceAddress: "",
        plantCapacityKw: initialCapacity,
        serviceType: initialService,
        scheduledDate: pickedDate,
        scheduledTimeSlot: pickedSlot,
        notes: "",
      });
      setRawPhone("");
    }

    setSuccessData(null);
    setError(null);
    setLocationSuccess(false);
    setLocationError(null);
    setDetectedCoords(null);
    setServiceDropdownOpen(false);

    // Fetch live slot counts and adjust selection if picked slot is full
    fetch("/api/bookings/availability")
      .then((r) => r.json())
      .then((data) => {
        if (data?.slotCounts) {
          const counts = data.slotCounts;
          const limit = data.maxPerSlot || MAX_BOOKINGS_PER_SLOT;
          setSlotCounts(counts);
          setMaxPerSlot(limit);

          if (availableDays.length > 0) {
            for (const day of availableDays) {
              const openSlot = getFirstOpenSlotForDate(day.dateStr, counts, limit);
              if (openSlot) {
                setFormData((prev) => {
                  const stillOpen =
                    prev.scheduledDate &&
                    prev.scheduledTimeSlot &&
                    !isSlotUnavailable(prev.scheduledDate, prev.scheduledTimeSlot, counts, limit);
                  if (stillOpen) return prev;
                  return {
                    ...prev,
                    scheduledDate: day.dateStr,
                    scheduledTimeSlot: openSlot,
                  };
                });
                break;
              }
            }
          }
        }
      })
      .catch(() => {});
  }, [isOpen, initialCapacity, initialService, availableDays]);

  const pushedModalHistoryRef = useRef(false);
  const ignoreNextPopRef = useRef(false);
  const resetFormAndCloseRef = useRef<() => void>(() => {});

  const resetFormAndClose = useCallback(() => {
    const session = getActiveUserSession();
    const defaultDate = availableDays[0]?.dateStr || "";

    if (session) {
      const clean = session.phone ? session.phone.replace(/\D/g, "").slice(-10) : "";
      setFormData({
        customerName: session.name || "",
        customerPhone: clean ? `+91 ${clean}` : "",
        serviceAddress: session.address || "",
        plantCapacityKw: initialCapacity,
        serviceType: initialService,
        scheduledDate: defaultDate,
        scheduledTimeSlot: "Morning (07:00 AM - 11:00 AM)",
        notes: "",
      });
      setRawPhone(clean);
    } else {
      setFormData({
        customerName: "",
        customerPhone: "",
        serviceAddress: "",
        plantCapacityKw: initialCapacity,
        serviceType: initialService,
        scheduledDate: defaultDate,
        scheduledTimeSlot: "Morning (07:00 AM - 11:00 AM)",
        notes: "",
      });
      setRawPhone("");
    }

    setSuccessData(null);
    setError(null);
    setLocationSuccess(false);
    setLocationError(null);
    setDetectedCoords(null);
    setServiceDropdownOpen(false);
    onClose();
  }, [availableDays, initialCapacity, initialService, onClose, currentUser]);

  useEffect(() => {
    resetFormAndCloseRef.current = resetFormAndClose;
  }, [resetFormAndClose]);

  // Clean reset when modal is closed from UI (X, backdrop, Esc, Done)
  const handleClose = useCallback(
    (options?: { skipHistoryBack?: boolean }) => {
      resetFormAndClose();
      if (
        !options?.skipHistoryBack &&
        typeof window !== "undefined" &&
        pushedModalHistoryRef.current
      ) {
        pushedModalHistoryRef.current = false;
        ignoreNextPopRef.current = true;
        window.history.back();
      } else {
        pushedModalHistoryRef.current = false;
      }
    },
    [resetFormAndClose]
  );

  // Mount-level capture listener so Next.js AppRouter never hijacks modal Back presses
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        e.stopImmediatePropagation();
        return;
      }
      if (pushedModalHistoryRef.current) {
        pushedModalHistoryRef.current = false;
        e.stopImmediatePropagation();
        resetFormAndCloseRef.current();
      }
    };

    const onHashChange = () => {
      if (pushedModalHistoryRef.current && window.location.hash !== "#booking") {
        pushedModalHistoryRef.current = false;
        resetFormAndCloseRef.current();
      }
    };

    window.addEventListener("popstate", onPopState, true);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("popstate", onPopState, true);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  // Push single #booking history entry when modal opens so phone/browser Back closes only the modal (1 step)
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    ignoreNextPopRef.current = false;
    if (!pushedModalHistoryRef.current) {
      const baseUrl = `${window.location.pathname}${window.location.search}`;
      window.history.pushState(
        { ...(window.history.state || {}), ssxBookingModal: true },
        "",
        `${baseUrl}#booking`
      );
      pushedModalHistoryRef.current = true;
    }
  }, [isOpen]);

  // Close dropdown or modal on Escape key press
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (serviceDropdownOpen) {
          setServiceDropdownOpen(false);
        } else {
          handleClose();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, serviceDropdownOpen, handleClose]);

  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [detectedCoords, setDetectedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectedPincode, setDetectedPincode] = useState<string | null>(null);

  const handleDetectLocation = async () => {
    setDetectingLocation(true);
    setLocationError(null);
    setLocationSuccess(false);

    try {
      const loc = await getCurrentLocationAddress();
      setFormData((prev) => ({
        ...prev,
        serviceAddress: loc.address,
      }));
      setDetectedCoords({ lat: loc.latitude, lng: loc.longitude });
      setDetectedPincode(loc.pincode || null);

      if (loc.pincode) {
        const areasRes = await fetch("/api/service-areas");
        const areasData = await areasRes.json();
        const supported = (areasData.areas || []).some(
          (area: { pincode: string }) => area.pincode === loc.pincode
        );
        if (!supported) {
          setLocationError(
            "This pincode is outside our current service areas. You can change your address or contact support."
          );
          setLocationSuccess(false);
          return;
        }
      }
      setLocationSuccess(true);
    } catch (err: any) {
      setLocationError(err.message || "Failed to detect location.");
    } finally {
      setDetectingLocation(false);
    }
  };

  if (!isOpen) return null;

  const selectedDayObj = availableDays.find((d) => d.dateStr === formData.scheduledDate) || availableDays[0];

  const serviceOptions: { value: string; label: string }[] = [
    ...(formData.serviceType &&
    !dynamicServices.some((s) => s.title === formData.serviceType) &&
    formData.serviceType !== "AMC_MONTHLY" &&
    formData.serviceType !== "AMC_QUARTERLY" &&
    formData.serviceType !== "ONE_TIME_CLEANING"
      ? [{ value: formData.serviceType, label: formData.serviceType.replace(/_/g, " ") }]
      : []),
    ...dynamicServices.map((s) => ({ value: s.title, label: s.title })),
    { value: "AMC_MONTHLY", label: "Turnkey Yearly AMC (12 Visits)" },
    { value: "AMC_QUARTERLY", label: "Quarterly AMC (4 Visits/Yr)" },
    { value: "ONE_TIME_CLEANING", label: "Standard Soft Water Wash" },
  ];

  const selectedServiceLabel =
    serviceOptions.find((opt) => opt.value === formData.serviceType)?.label ||
    formData.serviceType.replace(/_/g, " ");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 10-Digit Mobile validation
    const cleanPhone = rawPhone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number (e.g. 9876543210)");
      return;
    }

    // Strict 20-Day Validation
    const isValidDate = availableDays.some((d) => d.dateStr === formData.scheduledDate);
    if (!isValidDate) {
      setError("Please select a valid booking date within the next 20 days.");
      return;
    }

    if (isSlotUnavailable(formData.scheduledDate, formData.scheduledTimeSlot)) {
      setError("Selected time slot is no longer available. Please choose another open slot.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          serviceLatitude: detectedCoords?.lat ?? null,
          serviceLongitude: detectedCoords?.lng ?? null,
          servicePincode: detectedPincode,
          customerPhone: `+91 ${cleanPhone}`,
          estimatedPrice: initialPrice || 999,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit booking");

      setSuccessData(data.booking);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={() => handleClose()}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xl p-0 sm:p-4 overflow-hidden overscroll-none animate-in fade-in duration-200"
    >
      {/* Modal Sheet / Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#0A0A0D] border-t sm:border border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] shadow-[0_32px_90px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88dvh] my-0 sm:my-6 transition-all duration-300"
      >
        {/* Subtle Champagne-Gold Top Hairline */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-400/50 to-transparent shrink-0" />

        {/* Mobile Grab Handle */}
        <div className="sm:hidden w-10 h-1 bg-white/15 rounded-full mx-auto mt-2.5 shrink-0" />

        {/* Minimalist Modal Header */}
        <div className="px-5 sm:px-7 pt-4 pb-3.5 border-b border-white/[0.06] flex items-center justify-between relative z-10 shrink-0">
          <h3 className="text-lg sm:text-[21px] font-semibold text-white tracking-tight">
            Schedule Solar Cleaning
          </h3>

          <button
            type="button"
            onClick={() => handleClose()}
            className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-zinc-400 hover:text-white transition flex items-center justify-center cursor-pointer border border-white/[0.06] shrink-0"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        {successData ? (
          <div className="p-6 sm:p-8 text-center space-y-5 relative z-10 overflow-y-auto">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30 shadow-[0_0_25px_rgba(16,185,129,0.15)]">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <h3 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
              Booking Confirmed!
            </h3>

            <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.08] text-left space-y-3 text-xs">
              <div className="flex justify-between items-center pb-2.5 border-b border-white/[0.06]">
                <span className="text-zinc-400">Booking Reference</span>
                <span className="font-mono font-semibold text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-lg border border-amber-400/20">
                  {successData.bookingNumber}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Customer</span>
                <span className="font-medium text-white">{successData.customerName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Phone</span>
                <span className="font-mono text-white">{successData.customerPhone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Service</span>
                <span className="font-medium text-zinc-200 truncate max-w-[200px]">
                  {String(successData.serviceType || "").replace(/_/g, " ")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Schedule</span>
                <span className="font-medium text-white text-right">
                  {new Date(successData.scheduledDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  • {successData.scheduledTimeSlot}
                </span>
              </div>
            </div>

            <a
              href={buildWhatsAppUrl(
                `Hello SolarShineX! My booking is confirmed.\n*Booking Ref:* ${successData.bookingNumber}\n*Name:* ${successData.customerName}\n*Service:* ${String(successData.serviceType || "").replace(/_/g, " ")}\n*Capacity:* ${successData.plantCapacityKw} kW\n*Schedule:* ${new Date(successData.scheduledDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} (${successData.scheduledTimeSlot})`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold tracking-wide transition flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Booking Summary on WhatsApp</span>
            </a>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleClose()}
                className="h-11 rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold tracking-wide transition border border-white/[0.08] cursor-pointer"
              >
                Done
              </button>
              <Link
                href="/bookings"
                onClick={() => handleClose({ skipHistoryBack: true })}
                className="h-11 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-300 text-zinc-950 text-xs font-semibold tracking-wide transition hover:brightness-105 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>My Bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col min-h-0 relative z-10"
          >
            {/* Scrollable Form Content */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-4 scrollbar-thin scrollbar-thumb-zinc-800 overscroll-contain">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-base sm:text-sm font-medium text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400/70 focus:bg-white/[0.05] transition-all"
                />
              </div>

              {/* Phone & Plant Capacity Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Phone Number with fixed +91 prefix and max 10 digits */}
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative flex items-center h-[46px] bg-white/[0.03] border border-white/[0.08] rounded-2xl focus-within:border-amber-400/70 focus-within:bg-white/[0.05] transition-all">
                    <span className="pl-4 pr-2.5 text-xs font-semibold text-amber-400 select-none border-r border-white/[0.08] py-1">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      placeholder="98765 43210"
                      value={rawPhone}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setRawPhone(clean);
                        setFormData({ ...formData, customerPhone: clean ? `+91 ${clean}` : "" });
                      }}
                      className="w-full h-full pl-3 pr-4 bg-transparent text-base sm:text-sm font-medium text-white placeholder-zinc-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Plant Capacity (kW) Unified Stepper */}
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Plant Capacity (kW)
                  </label>
                  <div className="flex items-center h-[46px] bg-white/[0.03] border border-white/[0.08] rounded-2xl focus-within:border-amber-400/70 transition-all overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          plantCapacityKw: Math.max(1, Number(prev.plantCapacityKw || 1) - 1),
                        }))
                      }
                      className="w-11 h-full text-zinc-400 hover:text-white hover:bg-white/[0.05] flex items-center justify-center transition cursor-pointer shrink-0"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="1000"
                      required
                      value={formData.plantCapacityKw}
                      onChange={(e) =>
                        setFormData({ ...formData, plantCapacityKw: Math.max(1, Number(e.target.value)) })
                      }
                      className="flex-1 w-full h-full px-2 bg-transparent text-base sm:text-sm font-semibold text-center text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          plantCapacityKw: Number(prev.plantCapacityKw || 1) + 1,
                        }))
                      }
                      className="w-11 h-full text-zinc-400 hover:text-white hover:bg-white/[0.05] flex items-center justify-center transition cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Subtle Quick Capacity Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none -mt-1">
                {QUICK_CAPACITIES.map((kw) => {
                  const isActive = formData.plantCapacityKw === kw;
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => setFormData({ ...formData, plantCapacityKw: kw })}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer shrink-0 border ${
                        isActive
                          ? "bg-amber-400/15 text-amber-300 border-amber-400/50"
                          : "bg-white/[0.02] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/20"
                      }`}
                    >
                      {kw} kW
                    </button>
                  );
                })}
              </div>

              {/* Service Type (Custom Luxury Dropdown, Zero Native Clutter) */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Service Type
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setServiceDropdownOpen((prev) => !prev)}
                    aria-expanded={serviceDropdownOpen}
                    className={`w-full h-[46px] px-4 rounded-2xl bg-white/[0.03] border text-base sm:text-sm font-medium text-white flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      serviceDropdownOpen
                        ? "border-amber-400/70 bg-white/[0.05]"
                        : "border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <span className="truncate text-left">{selectedServiceLabel}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                        serviceDropdownOpen ? "rotate-180 text-amber-400" : ""
                      }`}
                    />
                  </button>

                  {serviceDropdownOpen && (
                    <div className="mt-1.5 rounded-2xl bg-[#121217] border border-white/[0.1] p-1.5 space-y-0.5 max-h-48 overflow-y-auto shadow-[0_20px_50px_rgba(0,0,0,0.85)] animate-in fade-in slide-in-from-top-1 duration-150">
                      {serviceOptions.map((opt) => {
                        const isSelected = formData.serviceType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, serviceType: opt.value });
                              setServiceDropdownOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition cursor-pointer ${
                              isSelected
                                ? "bg-amber-400/15 text-amber-300"
                                : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Installation Address with Use Current Location */}
              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label className="text-xs font-medium text-zinc-400 truncate">
                    Installation Address
                  </label>
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={detectingLocation}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300 hover:text-amber-200 bg-amber-400/[0.08] hover:bg-amber-400/15 px-2.5 py-1 rounded-full border border-amber-400/20 transition cursor-pointer select-none whitespace-nowrap shrink-0"
                    title="Auto-detect current installation location via GPS"
                  >
                    {detectingLocation ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
                        <span>Detecting...</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="w-3 h-3 text-amber-400" />
                        <span>Use Current Location</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Street, Society, City, Pincode"
                  value={formData.serviceAddress}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, serviceAddress: val });
                    setLocationSuccess(false);
                    if (!val.trim()) {
                      setDetectedCoords(null);
                      setDetectedPincode(null);
                    }
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-base sm:text-sm font-medium text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400/70 focus:bg-white/[0.05] transition-all"
                />
                {locationSuccess && (
                  <p className="text-[11px] text-emerald-400 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    <span>Location detected via GPS. Edit house/flat no. if needed.</span>
                  </p>
                )}
                {locationError && (
                  <p className="text-[11px] text-red-400 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                    <span>{locationError}</span>
                  </p>
                )}
              </div>

              {/* Preferred Date (Next 20 Days) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-zinc-400">
                    Preferred Date
                  </label>
                  {selectedDayObj && (
                    <span className="text-xs font-medium text-amber-300">
                      {selectedDayObj.fullLabel}
                    </span>
                  )}
                </div>

                {/* Horizontal Swipeable Day Pills */}
                <div
                  ref={dateScrollRef}
                  className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none scroll-smooth -mx-1 px-1"
                >
                  {availableDays.map((d) => {
                    const isSelected = formData.scheduledDate === d.dateStr;
                    const firstOpen = getFirstOpenSlotForDate(d.dateStr);
                    const isDayClosed = !firstOpen;
                    return (
                      <button
                        key={d.dateStr}
                        type="button"
                        disabled={isDayClosed}
                        onClick={() => {
                          if (isDayClosed) return;
                          const nextSlot = !isSlotUnavailable(d.dateStr, formData.scheduledTimeSlot)
                            ? formData.scheduledTimeSlot
                            : (firstOpen as string);
                          setFormData({
                            ...formData,
                            scheduledDate: d.dateStr,
                            scheduledTimeSlot: nextSlot,
                          });
                        }}
                        className={`flex flex-col items-center justify-center min-w-[60px] py-2.5 px-2 rounded-2xl border transition-all shrink-0 select-none ${
                          isDayClosed
                            ? "bg-white/[0.01] text-zinc-600 border-white/[0.04] opacity-40 cursor-not-allowed"
                            : isSelected
                            ? "bg-amber-400/15 text-white border-amber-400/80 shadow-[0_0_20px_rgba(245,158,11,0.12)] cursor-pointer"
                            : "bg-white/[0.02] text-zinc-400 border-white/[0.07] hover:border-white/20 hover:text-zinc-200 cursor-pointer"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-medium ${
                            isDayClosed
                              ? "text-zinc-600"
                              : isSelected
                              ? "text-amber-300"
                              : d.dayName === "Today"
                              ? "text-amber-400/80"
                              : "text-zinc-500"
                          }`}
                        >
                          {d.dayName}
                        </span>
                        <span
                          className={`text-base font-semibold my-0.5 leading-none ${
                            isDayClosed ? "text-zinc-600" : isSelected ? "text-white" : "text-zinc-200"
                          }`}
                        >
                          {d.dateNum}
                        </span>
                        <span
                          className={`text-[10px] ${
                            isDayClosed ? "text-zinc-600" : isSelected ? "text-amber-200/80" : "text-zinc-500"
                          }`}
                        >
                          {isDayClosed ? "Ended" : d.month}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Time Slot (3-Column Segmented Cards with Past & Full guards) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-zinc-400">
                    Time Slot
                  </label>
                  <span className="text-[11px] text-zinc-500">
                    {availableDays.length > 0 && isSlotUnavailable(formData.scheduledDate, formData.scheduledTimeSlot)
                      ? "Choose an available slot"
                      : "Instant confirmation"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const isPast = isSlotPastForDate(formData.scheduledDate, slot.label);
                    const booked = slotCounts[formData.scheduledDate]?.[slot.label] || 0;
                    const isFull = booked >= maxPerSlot;
                    const isDisabled = isPast || isFull;
                    const spotsLeft = Math.max(0, maxPerSlot - booked);
                    const isSelected = !isDisabled && formData.scheduledTimeSlot === slot.label;
                    const Icon = slot.icon;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          if (!isDisabled) {
                            setFormData({ ...formData, scheduledTimeSlot: slot.label });
                          }
                        }}
                        className={`py-2.5 px-2 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 select-none ${
                          isDisabled
                            ? "bg-white/[0.01] border-white/[0.04] text-zinc-600 opacity-45 cursor-not-allowed"
                            : isSelected
                            ? "bg-amber-400/15 border-amber-400/80 text-white shadow-[0_0_20px_rgba(245,158,11,0.12)] cursor-pointer"
                            : "bg-white/[0.02] border-white/[0.07] text-zinc-400 hover:border-white/20 hover:text-zinc-200 cursor-pointer"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 ${
                            isDisabled ? "text-zinc-600" : isSelected ? "text-amber-400" : "text-zinc-500"
                          }`}
                        />
                        <span
                          className={`text-xs font-semibold leading-tight ${
                            isDisabled ? "text-zinc-500 line-through" : isSelected ? "text-white" : "text-zinc-200"
                          }`}
                        >
                          {slot.title}
                        </span>
                        <span
                          className={`text-[10px] ${
                            isDisabled
                              ? "text-zinc-600"
                              : isSelected
                              ? "text-amber-300/90"
                              : spotsLeft === 1
                              ? "text-amber-400"
                              : "text-zinc-500"
                          }`}
                        >
                          {isPast
                            ? "Passed"
                            : isFull
                            ? "Slot Full"
                            : spotsLeft === 1
                            ? "1 left"
                            : slot.shortTime}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Minimalist Sticky Action Bar */}
            <div className="px-5 sm:px-7 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[0.06] bg-[#0A0A0D]/95 backdrop-blur-xl shrink-0">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-300 text-zinc-950 text-sm font-semibold tracking-wide shadow-[0_8px_30px_rgba(245,158,11,0.22)] hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-950" />
                    <span>Confirming...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4 text-zinc-950" />
                    <span>Confirm Cleaning Booking</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
