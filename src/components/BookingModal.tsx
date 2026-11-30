"use client";

import { useState, useEffect } from "react";
import { X, Calendar, Phone, MapPin, Zap, CheckCircle2, Loader2, Sparkles, AlertCircle } from "lucide-react";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCapacity?: number;
  initialService?: string;
  initialPrice?: number;
}

export default function BookingModal({
  isOpen,
  onClose,
  initialCapacity = 5,
  initialService = "ONE_TIME_CLEANING",
  initialPrice = 999,
}: BookingModalProps) {
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    serviceAddress: "",
    plantCapacityKw: initialCapacity,
    serviceType: initialService,
    scheduledDate: "",
    scheduledTimeSlot: "08:00 AM - 11:00 AM",
    notes: "",
  });

  const [dynamicServices, setDynamicServices] = useState<{ id: number; title: string; price?: number | null }[]>([]);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => {
        if (d?.services && Array.isArray(d.services)) {
          setDynamicServices(d.services);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        plantCapacityKw: initialCapacity,
        serviceType: initialService,
      }));
    }
  }, [isOpen, initialService, initialCapacity]);

  useEffect(() => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    setFormData((prev) => ({ ...prev, scheduledDate: tomorrow }));
  }, []);

  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Compute live price estimate
  const currentCapacity = Number(formData.plantCapacityKw) || 5;
  const matchedService = dynamicServices.find(
    (s) => s.title.toLowerCase() === formData.serviceType.toLowerCase()
  );

  const estimatedPrice =
    formData.serviceType === "AMC_MONTHLY"
      ? 7999
      : formData.serviceType === "AMC_QUARTERLY"
      ? 3499
      : matchedService?.price
      ? matchedService.price
      : Math.max(699, currentCapacity * 99);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          estimatedPrice,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl overflow-y-auto">
      <div className="relative w-full max-w-lg glass-panel rounded-2xl p-6 sm:p-8 border border-white/[0.08] bg-[#0E0E12]/95 shadow-[0_25px_70px_rgba(0,0,0,0.95)] my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {successData ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-2xl font-black text-white">Booking Confirmed!</h3>
            <p className="text-sm text-zinc-300">
              Your service slot has been reserved. Our technician team will reach out with water TDS test equipment on schedule.
            </p>

            <div className="p-4 rounded-xl bg-[#141419] border border-white/[0.08] text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Booking Reference:</span>
                <span className="font-bold text-amber-400">{successData.bookingNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Customer:</span>
                <span className="font-semibold text-white">{successData.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Scheduled Date:</span>
                <span className="font-semibold text-white">
                  {new Date(successData.scheduledDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })} ({successData.scheduledTimeSlot})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Estimated Total:</span>
                <span className="font-bold text-emerald-400">₹{successData.estimatedPrice}</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={onClose}
                className="btn-luxury-secondary w-full py-3.5 text-xs"
              >
                Close &amp; Back to Site
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400/10 text-amber-400 border border-amber-400/20 mb-2">
                <Sparkles className="w-3 h-3" />
                <span>Instant Service Booking</span>
              </div>
              <h3 className="text-2xl font-black text-white">Schedule Solar Cleaning</h3>
              <p className="text-xs text-slate-400 mt-1">
                Zero advance payment required. Pay only after verified power generation boost.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3 text-left">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Patel"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Phone Number (WhatsApp) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={formData.customerPhone}
                    onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Plant Capacity (kW) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    required
                    value={formData.plantCapacityKw}
                    onChange={(e) =>
                      setFormData({ ...formData, plantCapacityKw: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Service Type *
                </label>
                <select
                  value={formData.serviceType}
                  onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#141419] border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  {/* If custom or selected initial service is not in dynamic list, show it */}
                  {formData.serviceType &&
                    !dynamicServices.some((s) => s.title === formData.serviceType) &&
                    formData.serviceType !== "AMC_MONTHLY" &&
                    formData.serviceType !== "AMC_QUARTERLY" && (
                      <option value={formData.serviceType}>
                        {formData.serviceType.replace(/_/g, " ")}
                      </option>
                    )}
                  {dynamicServices.map((s) => (
                    <option key={s.id} value={s.title}>
                      {s.title} {s.price ? `(₹${s.price.toLocaleString("en-IN")})` : ""}
                    </option>
                  ))}
                  <option value="AMC_MONTHLY">Turnkey Yearly AMC (Monthly 12 Visits - ₹7,999)</option>
                  <option value="AMC_QUARTERLY">Quarterly AMC (4 Visits/Year - ₹3,499)</option>
                  <option value="ONE_TIME_CLEANING">Standard One-Time Soft Water Wash</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Installation Address &amp; City *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Street, Society, City, Pincode"
                  value={formData.serviceAddress}
                  onChange={(e) => setFormData({ ...formData, serviceAddress: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.scheduledDate}
                    onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#141419] border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={formData.scheduledTimeSlot}
                    onChange={(e) =>
                      setFormData({ ...formData, scheduledTimeSlot: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#141419] border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="08:00 AM - 11:00 AM">Morning (08:00 AM - 11:00 AM)</option>
                    <option value="11:00 AM - 02:00 PM">Mid-Day (11:00 AM - 02:00 PM)</option>
                    <option value="03:00 PM - 06:00 PM">Late Afternoon (03:00 PM - 06:00 PM)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Estimated Price summary */}
            <div className="p-3 rounded-xl bg-[#141419]/90 border border-white/[0.08] flex justify-between items-center text-xs">
              <span className="text-zinc-400">Estimated Total:</span>
              <span className="text-base font-black text-amber-400">
                ₹{estimatedPrice.toLocaleString("en-IN")}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-luxury-primary w-full py-4 text-xs tracking-wider"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Reserving Slot...</span>
                </>
              ) : (
                <>
                  <Calendar className="w-4 h-4 text-amber-400" />
                  <span>Confirm Free Inspection &amp; Cleaning</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
