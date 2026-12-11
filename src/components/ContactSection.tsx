"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Send,
  CheckCircle2,
  Sparkles,
  Loader2,
  Calendar,
  AlertCircle,
} from "lucide-react";
import { getCurrentLocationAddress } from "@/lib/geolocation";
import { SITE_CONTACT, buildWhatsAppUrl, buildMailtoUrl } from "@/lib/siteConfig";
import { Reveal } from "@/components/Reveal";

interface ContactSectionProps {
  currentUser?: {
    id?: string | number;
    phone: string;
    name: string;
    role?: string;
    email?: string | null;
    address?: string;
  } | null;
  isStandalonePage?: boolean;
}

export default function ContactSection({
  currentUser: initialUser,
  isStandalonePage,
}: ContactSectionProps) {
  const pathname = usePathname();
  const isContactPage = isStandalonePage || pathname === "/contact";

  const [currentUser, setCurrentUser] = useState(initialUser);

  const [formData, setFormData] = useState({
    fullName: initialUser?.name || "",
    phoneNumber: initialUser?.phone ? initialUser.phone.replace(/\D/g, "").slice(-10) : "",
    address: initialUser?.address || "",
    solarPanelSize: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [detectedPincode, setDetectedPincode] = useState<string | null>(null);

  const handleDetectLocation = async () => {
    setDetectingLocation(true);
    setLocationError(null);
    setLocationSuccess(false);

    try {
      const loc = await getCurrentLocationAddress();
      setFormData((prev) => ({
        ...prev,
        address: loc.address,
      }));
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

  // Sync prop changes
  useEffect(() => {
    if (initialUser !== undefined) {
      setCurrentUser(initialUser);
    }
  }, [initialUser]);

  // Check /api/auth/me if initialUser was not passed
  useEffect(() => {
    if (initialUser === undefined) {
      fetch("/api/auth/me")
        .then((res) => res.json())
        .then((data) => {
          if (data?.authenticated && data?.user) {
            setCurrentUser(data.user);
          }
        })
        .catch(() => {});
    }
  }, [initialUser]);

  // Auto-fill input values whenever currentUser is available
  useEffect(() => {
    if (currentUser) {
      const cleanPhone = currentUser.phone ? currentUser.phone.replace(/\D/g, "").slice(-10) : "";
      setFormData((prev) => ({
        ...prev,
        fullName: currentUser.name || prev.fullName,
        phoneNumber: cleanPhone || prev.phoneNumber,
        address: prev.address || currentUser.address || "",
      }));
    }
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const effectiveName = formData.fullName.trim() || currentUser?.name?.trim() || "";
    if (!effectiveName) {
      setError("Please enter your full name.");
      return;
    }

    const rawPhone = formData.phoneNumber || currentUser?.phone || "";
    const cleanPhone = rawPhone.replace(/\D/g, "").slice(-10);
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!formData.address.trim()) {
      setError("Please enter your solar panel installation address.");
      return;
    }

    setLoading(true);

    try {
      // 1. Save directly into MySQL database
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: effectiveName,
          phoneNumber: cleanPhone,
          address: formData.address,
          pincode: detectedPincode,
          solarPanelSize: formData.solarPanelSize || "Not specified",
          message: formData.message,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit request.");
      }

      setSubmitted(true);

      // 2. Prefilled WhatsApp message
      const whatsappMsg =
        `Hello SolarShineX! I want to book a solar cleaning service.\n\n` +
          `*Name:* ${effectiveName}\n` +
          `*Phone:* +91 ${cleanPhone}\n` +
          `*Address:* ${formData.address.trim()}\n` +
          `*Panel Capacity:* ${formData.solarPanelSize || "Not specified"}\n` +
          (formData.message.trim() ? `*Notes:* ${formData.message.trim()}\n` : "");

      // Open WhatsApp in new tab for direct communication
      const whatsappUrl = buildWhatsAppUrl(whatsappMsg);
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      setError(err.message || "Failed to submit. Please try WhatsApp directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className={`relative overflow-x-clip ${isContactPage ? "pt-0 pb-24" : "py-24"}`}>
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-b from-amber-500/10 via-orange-500/5 to-transparent blur-[140px] pointer-events-none -z-10 animate-ssx-orb" />

      {/* Standalone /contact Page Luxury Hero Header */}
      {isContactPage && (
        <div className="relative w-full py-24 sm:py-32 mb-16 overflow-hidden border-b border-white/[0.08]">
          {/* Background Image with Cinematic Overlays */}
          <div className="absolute inset-0 z-0">
            <img
              src="https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572514/solarshinex/services/commercial-cleaning-cover.jpg"
              alt="SolarShineX Commercial & Residential Solar Panel Cleaning"
              className="w-full h-full object-cover object-center filter brightness-[0.40] contrast-[1.12] animate-ssx-kenburns"
            />
            {/* Gradients */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#08080A]/85 via-[#08080A]/60 to-[#08080A]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08080A]/80 via-transparent to-[#08080A]/80" />
            <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-[#08080A] to-transparent pointer-events-none" />
            <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-[#08080A] to-transparent pointer-events-none" />
          </div>

          <Reveal variant="up">
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wide bg-black/60 backdrop-blur-md text-amber-300 border border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>24/7 Priority Operations &amp; Support</span>
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight uppercase font-serif drop-shadow-[0_4px_30px_rgba(0,0,0,0.9)]">
              Get In Touch With{" "}
              <span className="block sm:inline font-sans font-black gold-gradient-text tracking-normal drop-shadow-[0_6px_35px_rgba(245,158,11,0.5)]">
                Our Solar Experts
              </span>
            </h1>

            <p className="text-zinc-300 text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed drop-shadow-md font-medium">
              Have a question, need a custom commercial/industrial cleaning quote, or want a free site consultation? Our specialists respond within 15 minutes.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-zinc-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>&lt; 15 Min Rapid Response</span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-zinc-200">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span>Pan-Gujarat Crew Fleet</span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-zinc-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                <span>100% Factory Warranty Safe</span>
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Section Header (Homepage only) */}
        {!isContactPage && (
          <Reveal variant="up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-gradient-to-r from-amber-500/15 to-amber-500/5 text-amber-300 border border-amber-500/30">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>24/7 Priority Operations &amp; Support</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Get In Touch With{" "}
              <span className="gold-gradient-text">Our Solar Experts</span>
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
              Have a question, need a bulk commercial or factory solar cleaning quote, or want a free callback? Our specialists respond within 15 minutes.
            </p>
          </div>
          </Reveal>
        )}

        {/* Two-Column Grid: Info & Action Cards (Left) + Booking Form (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Executive Info Card + 4 Quick Action Pills */}
          <Reveal variant="left" delay={60} className="lg:col-span-5 space-y-6">
            
            {/* Main Contact Card */}
            <div className="glass-card ssx-sheen rounded-3xl p-7 sm:p-9 border border-white/[0.08] bg-gradient-to-br from-[#121217] via-[#0E0E12] to-[#0A0A0D] shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden space-y-6">
              {/* Subtle top amber highlight */}
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

              {/* Title & Brand */}
              <div>
                <h3 className="text-2xl font-black text-white mt-2">
                  SolarShineX Cleaning
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Get in touch with our experts.
                </p>
              </div>

              {/* Contact Information List */}
              <div className="space-y-4 pt-2">
                {/* Address */}
                <div className="flex items-start gap-3.5 group">
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0 text-amber-400 group-hover:border-amber-400/50 transition">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="text-xs leading-relaxed text-zinc-300">
                    36, Bhagyoday Society, Thakkarbapanagar Road,
                    <br />
                    Ahmedabad, Gujarat 382350
                  </div>
                </div>

                {/* Phone */}
                <a
                  href={SITE_CONTACT.phoneTelHref}
                  className="flex items-center gap-3.5 group transition"
                >
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0 text-amber-400 group-hover:border-amber-400/50 transition">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="text-sm font-bold text-white group-hover:text-amber-400 transition">
                    {SITE_CONTACT.phoneDisplay}
                  </div>
                </a>

                {/* Email */}
                <a
                  href={SITE_CONTACT.emailMailtoHref}
                  className="flex items-center gap-3.5 group transition"
                >
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0 text-amber-400 group-hover:border-amber-400/50 transition">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold text-zinc-300 group-hover:text-amber-400 transition">
                    {SITE_CONTACT.email}
                  </div>
                </a>
              </div>
            </div>

            {/* 4 Quick Action Tiles Below Card (Call Now, WhatsApp, Email, Directions) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* 1. Call Now */}
              <a
                href={SITE_CONTACT.phoneTelHref}
                className="glass-card ssx-sheen p-4 rounded-2xl border border-white/[0.08] bg-[#121216]/90 hover:border-amber-400/40 transition flex flex-col items-center justify-center text-center gap-2 group shadow-lg"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-400/10 text-amber-400 border border-amber-400/20 flex items-center justify-center group-hover:scale-110 transition">
                  <Phone className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-zinc-200 group-hover:text-amber-400 transition">
                  Call Now
                </span>
              </a>

              {/* 2. WhatsApp */}
              <a
                href={buildWhatsAppUrl("Hello SolarShineX, I am interested in solar panel cleaning services.")}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-card ssx-sheen p-4 rounded-2xl border border-white/[0.08] bg-[#121216]/90 hover:border-emerald-400/40 transition flex flex-col items-center justify-center text-center gap-2 group shadow-lg"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-zinc-200 group-hover:text-emerald-400 transition">
                  WhatsApp
                </span>
              </a>

              {/* 3. Email */}
              <a
                href={buildMailtoUrl("SolarShineX Cleaning Inquiry")}
                className="glass-card ssx-sheen p-4 rounded-2xl border border-white/[0.08] bg-[#121216]/90 hover:border-orange-400/40 transition flex flex-col items-center justify-center text-center gap-2 group shadow-lg"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 border border-orange-500/20 flex items-center justify-center group-hover:scale-110 transition">
                  <Mail className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-zinc-200 group-hover:text-orange-400 transition">
                  Email
                </span>
              </a>

              {/* 4. Directions */}
              <a
                href="https://www.google.com/maps/search/?api=1&query=36+Bhagyoday+Society+Thakkarbapanagar+Road+Ahmedabad+Gujarat+382350"
                target="_blank"
                rel="noopener noreferrer"
                className="glass-card ssx-sheen p-4 rounded-2xl border border-white/[0.08] bg-[#121216]/90 hover:border-purple-400/40 transition flex flex-col items-center justify-center text-center gap-2 group shadow-lg"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center group-hover:scale-110 transition">
                  <Navigation className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-zinc-200 group-hover:text-purple-400 transition">
                  Directions
                </span>
              </a>
            </div>

          </Reveal>

          {/* RIGHT COLUMN: Book a Cleaning Form */}
          <Reveal
            variant="right"
            delay={140}
            className="lg:col-span-7 glass-card ssx-sheen rounded-3xl p-7 sm:p-9 border border-white/[0.08] bg-[#121216]/95 shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative"
          >
            {submitted ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-white">Inquiry Received!</h3>
                <p className="text-sm text-zinc-300 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{formData.fullName}</strong>. Your inquiry has been registered in our database. We have also opened WhatsApp so you can chat with our specialist directly.
                </p>
                <div className="pt-4 flex justify-center">
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({
                        fullName: "",
                        phoneNumber: "",
                        address: "",
                        solarPanelSize: "",
                        message: "",
                      });
                    }}
                    className="btn-luxury-secondary text-xs px-6 py-2.5"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1">
                  <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    Request a Free Callback
                  </h3>
                  <p className="text-xs text-zinc-400">
                    For general questions, custom plant quotes, or site consultation requests.
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                    {error}
                  </div>
                )}

                {/* Full Name & Phone Number (Values auto-filled if user is logged in) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your name"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-xl bg-black/40 border border-zinc-800 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Phone Number *
                    </label>
                    <div className="relative flex">
                      <div className="flex items-center px-3.5 rounded-l-xl bg-zinc-900 border border-r-0 border-zinc-800 text-xs font-bold text-zinc-300 select-none">
                        +91
                      </div>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="98765 43210"
                        value={formData.phoneNumber}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            phoneNumber: e.target.value.replace(/\D/g, ""),
                          })
                        }
                        className="w-full px-4 py-3 rounded-r-xl bg-black/40 border border-zinc-800 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
                      />
                    </div>
                  </div>
                </div>

                {/* Installation Address */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Installation Address *
                    </label>
                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      disabled={detectingLocation}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 transition cursor-pointer select-none"
                      title="Auto-detect current installation location via GPS"
                    >
                      {detectingLocation ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                          <span>Detecting GPS...</span>
                        </>
                      ) : (
                        <>
                          <MapPin className="w-3.5 h-3.5 text-amber-400" />
                          <span>Use Current Location</span>
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Your solar panel location (or click Use Current Location)"
                    value={formData.address}
                    onChange={(e) => {
                      setFormData({ ...formData, address: e.target.value });
                      setLocationSuccess(false);
                      setDetectedPincode(null);
                    }}
                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-zinc-800 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
                  />
                  {locationSuccess && (
                    <p className="text-xs text-emerald-400 flex items-center gap-1.5 mt-1 animate-in fade-in">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      <span>Location auto-filled via GPS. You can add house/flat no. if needed.</span>
                    </p>
                  )}
                  {locationError && (
                    <p className="text-xs text-red-400 flex items-center gap-1.5 mt-1 animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                      <span>{locationError}</span>
                    </p>
                  )}
                </div>

                {/* Solar Panel Size Dropdown */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Solar Panel Size
                  </label>
                  <select
                    value={formData.solarPanelSize}
                    onChange={(e) =>
                      setFormData({ ...formData, solarPanelSize: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl bg-[#141419] border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-400 transition"
                  >
                    <option value="">Select panel capacity</option>
                    <option value="1–5 kW (Residential)">
                      1–5 kW (Residential)
                    </option>
                    <option value="5–10 kW (Residential/Small Office)">
                      5–10 kW (Residential/Small Office)
                    </option>
                    <option value="10–25 kW (Commercial)">
                      10–25 kW (Commercial)
                    </option>
                    <option value="25–100 kW (Industrial)">
                      25–100 kW (Industrial)
                    </option>
                    <option value="100 kW+ (Large Industrial)">
                      100 kW+ (Large Industrial)
                    </option>
                  </select>
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Message
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Any additional details..."
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-zinc-800 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition resize-none"
                  />
                </div>

                {/* Send Request Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-luxury-primary w-full py-4 text-xs sm:text-sm tracking-wider flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                        <span>Submitting to Database...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-amber-400" />
                        <span>Send Request via WhatsApp</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </Reveal>

        </div>

        {/* BOTTOM SECTION: Full-Width Interactive Google Maps Embed */}
        <Reveal variant="up" delay={100}>
        <div className="space-y-4 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <h3 className="text-lg font-black text-white">Our Ahmedabad Location</h3>
            </div>
            <span className="text-xs text-zinc-400">
              36, Bhagyoday Society, Thakkarbapanagar Road, Ahmedabad, Gujarat 382350
            </span>
          </div>

          <div className="w-full h-[380px] sm:h-[450px] rounded-3xl overflow-hidden border border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative bg-[#121216]">
            <iframe
              title="SolarShineX Ahmedabad Location"
              src="https://www.google.com/maps?q=36,+Bhagyoday+Society,+Thakkarbapanagar+Road,+Ahmedabad,+Gujarat+382350&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0, filter: "invert(90%) hue-rotate(180deg) contrast(95%)" }}
              allowFullScreen={false}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
          </div>
        </div>
        </Reveal>

      </div>
    </section>
  );
}
