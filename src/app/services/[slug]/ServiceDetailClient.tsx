"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Sparkles,
  ChevronDown,
  Layers,
  Star,
  ListChecks,
  Home,
  ChevronRight,
  Award,
  Zap,
  Droplets,
  ThermometerSun,
  Activity,
  MessageCircle,
  Wrench,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import BeforeAfterComparator from "@/components/BeforeAfterComparator";
import { Reveal, ScrollProgressBeam } from "@/components/Reveal";
import type { RichServicePayload } from "@/lib/serviceContent";

interface ServiceDetailClientProps {
  service: RichServicePayload;
  relatedServices: RichServicePayload[];
}

function resolveIcon(iconName?: string) {
  switch (iconName) {
    case "Droplets":
      return Droplets;
    case "ThermometerSun":
      return ThermometerSun;
    case "Activity":
      return Activity;
    case "ShieldCheck":
      return ShieldCheck;
    case "MessageCircle":
      return MessageCircle;
    case "Zap":
      return Zap;
    case "Wrench":
      return Wrench;
    case "Sun":
      return Sun;
    case "Award":
      return Award;
    default:
      return Sparkles;
  }
}

function parseNumericPrice(rawPrice?: string | number | null, fallback?: number | null): number {
  if (typeof rawPrice === "number" && !Number.isNaN(rawPrice) && rawPrice > 0) return rawPrice;
  if (typeof rawPrice === "string") {
    const digits = rawPrice.replace(/[^\d]/g, "");
    const parsed = Number(digits);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  return fallback && fallback > 0 ? fallback : 699;
}

export default function ServiceDetailClient({
  service,
  relatedServices,
}: ServiceDetailClientProps) {
  const [activeTab, setActiveTab] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [heroMuted, setHeroMuted] = useState(true);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  const [currentUser, setCurrentUser] = useState<{
    id?: string | number;
    phone: string;
    name: string;
    role: string;
    email?: string | null;
    address?: string;
  } | null>(null);
  const [bookingServiceName, setBookingServiceName] = useState(service.title);
  const [bookingPrice, setBookingPrice] = useState<number>(service.price || 699);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) setCurrentUser(parsed);
      }
    } catch {}
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
          } catch {}
        }
      })
      .catch(() => {});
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

  const Icon = resolveIcon(service.icon);
  const activeSection = service.interactiveSections[activeTab] || service.interactiveSections[0];

  const handleOpenBooking = (pkgTitle?: string, pkgPrice?: string) => {
    setBookingServiceName(pkgTitle ? `${service.title} — ${pkgTitle}` : service.title);
    setBookingPrice(parseNumericPrice(pkgPrice, service.price));
    setBookingOpen(true);
  };

  const toggleHeroMute = () => {
    setHeroMuted((prev) => {
      const next = !prev;
      if (heroVideoRef.current) {
        heroVideoRef.current.muted = next;
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-[#08080a] text-zinc-100 flex flex-col selection:bg-amber-400 selection:text-black overflow-x-clip">
      <ScrollProgressBeam />
      <Navbar
        onOpenBooking={() => handleOpenBooking()}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {/* FULL-BLEED CINEMA BACKGROUND HERO (Title & Controls Layered Over Background Media) */}
        <section className="relative min-h-[78vh] sm:min-h-[85vh] flex items-end overflow-hidden border-b border-white/[0.08] pt-28 pb-12 sm:pb-16">
          {/* Background Video / Cover Image */}
          <div className="absolute inset-0 z-0 bg-[#08080a]">
            {service.heroVideoUrl ? (
              <video
                ref={heroVideoRef}
                src={service.heroVideoUrl}
                poster={service.coverImageUrl || undefined}
                autoPlay
                loop
                muted={heroMuted}
                playsInline
                className="w-full h-full object-cover object-center scale-[1.02]"
              />
            ) : service.coverImageUrl ? (
              <img
                src={service.coverImageUrl}
                alt={service.title}
                className="w-full h-full object-cover object-center opacity-85"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#14120c] via-[#08080a] to-[#08080a]" />
            )}

            {/* Deep Obsidian Editorial Vignettes for Crisp Contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/70 to-black/45" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08080a]/95 via-[#08080a]/55 to-transparent" />
            <div className="absolute -bottom-32 -left-24 w-[480px] h-[480px] rounded-full bg-amber-500/10 blur-[140px] pointer-events-none animate-ssx-orb" />
          </div>

          {/* Optional Mute Toggle Pill for Hero Video */}
          {service.heroVideoUrl && (
            <button
              type="button"
              onClick={toggleHeroMute}
              aria-label={heroMuted ? "Unmute showcase video" : "Mute showcase video"}
              className="absolute bottom-4 right-4 sm:top-24 sm:bottom-auto sm:right-8 z-20 px-3 py-2 rounded-full bg-black/70 backdrop-blur-xl border border-white/15 text-xs font-semibold text-zinc-200 hover:border-amber-400/50 hover:text-amber-300 transition flex items-center gap-1.5"
            >
              {heroMuted ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span className="hidden sm:inline">{heroMuted ? "Audio Muted" : "Audio Live"}</span>
            </button>
          )}

          {/* Hero Foreground Typography */}
          <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-zinc-400 mb-5 flex-wrap max-w-full">
              <Link href="/" className="hover:text-amber-400 transition flex items-center gap-1">
                <Home className="w-3.5 h-3.5" /> Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              <Link href="/#services" className="hover:text-amber-400 transition">
                Services
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              <span className="text-amber-400 font-semibold truncate">{service.title}</span>
            </nav>

            <div className="max-w-3xl space-y-5">
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider backdrop-blur-md border ${
                    service.bgColor || "bg-amber-500/15"
                  } ${service.iconColor || "text-amber-400"} ${
                    service.borderColor || "border-amber-500/30"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {service.badge || "Solar Engineering"}
                </span>

                {service.isFeatured && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-400 text-black shadow-lg shadow-amber-400/20">
                    <Star className="w-3 h-3 fill-black" /> Flagship Service
                  </span>
                )}
              </div>

              {/* Hero Title Overlay */}
              <h1 className="text-3xl sm:text-5xl lg:text-[3.75rem] font-black tracking-tight text-white leading-[1.06] drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
                {service.heroTitle || service.title}
              </h1>

              {/* Hero Subtitle Overlay */}
              <p className="text-sm sm:text-lg lg:text-xl text-zinc-200 leading-relaxed max-w-2xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
                {service.heroSubtitle || service.tagline || service.shortDesc || service.description}
              </p>

              {/* Frosted Glass Telemetry Chips */}
              <div className="flex flex-wrap gap-3 pt-1">
                <div className="px-4 py-2.5 rounded-2xl bg-black/65 backdrop-blur-xl border border-white/12 flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                      Starting Rate
                    </div>
                    <div className="text-sm font-black text-white">
                      {service.price ? `₹${service.price.toLocaleString("en-IN")}` : "Custom Quote"}
                    </div>
                  </div>
                </div>

                {service.duration && (
                  <div className="px-4 py-2.5 rounded-2xl bg-black/65 backdrop-blur-xl border border-white/12 flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                        Execution Time
                      </div>
                      <div className="text-sm font-black text-white">{service.duration}</div>
                    </div>
                  </div>
                )}

                {service.warrantyText && (
                  <div className="px-4 py-2.5 rounded-2xl bg-emerald-950/60 backdrop-blur-xl border border-emerald-400/25 flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                        Warranty Protected
                      </div>
                      <div className="text-xs font-bold text-white line-clamp-1 max-w-[230px]">
                        {service.warrantyText}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenBooking()}
                  className="ssx-sheen inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-black text-sm tracking-wide transition shadow-xl shadow-amber-400/25"
                >
                  <span>Book This Service</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {service.packages.length > 0 && (
                  <a
                    href="#packages"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-black/65 backdrop-blur-xl hover:bg-white/10 border border-white/15 text-zinc-100 font-bold text-sm transition"
                  >
                    <span>View Packages ({service.packages.length})</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* TRUST RIBBON */}
        <div className="border-b border-white/[0.06] bg-[#0c0c0f]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-center sm:justify-between gap-4 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              TDS &lt; 30 PPM Certified Chemistry
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              100% OEM Module Warranty Compliant
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Timestamped Before / After Digital Proof
            </span>
          </div>
        </div>

        {/* FULL ENGINEERING SUMMARY & HIGHLIGHTS */}
        <section className="py-12 sm:py-16 bg-[#08080a] border-b border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="glass-card rounded-3xl border border-white/[0.08] bg-[#0e0e12]/90 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  Technical Engineering Overview
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Why Standard Cleaning Fails &amp; How <span className="gold-gradient-text">SolarShineX</span> Delivers
                </h2>
                <p className="text-sm sm:text-base text-zinc-300 leading-relaxed whitespace-pre-line">
                  {service.description}
                </p>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                {service.features.map((feat, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center gap-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-zinc-200">{feat}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* PROCEDURES & BENEFITS SPLIT */}
        {(service.procedures.length > 0 || service.benefits.length > 0) && (
          <section className="py-14 sm:py-20 bg-[#08080a] relative border-b border-white/[0.06]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
              {service.procedures.length > 0 && (
                <Reveal className="space-y-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-400">
                      <ListChecks className="w-3.5 h-3.5" /> Standard Operating Procedure
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-black text-white mt-1.5">
                      Step-by-Step Execution Protocol
                    </h2>
                  </div>

                  <div className="space-y-3.5 relative before:absolute before:left-5 before:top-6 before:bottom-6 before:w-px before:bg-gradient-to-b before:from-amber-400/60 before:via-white/10 before:to-transparent">
                    {service.procedures.map((step, idx) => (
                      <div
                        key={idx}
                        className="relative flex items-start gap-4 p-4 rounded-2xl bg-[#0e0e12]/90 border border-white/[0.08] hover:border-amber-400/35 transition"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#08080a] border border-amber-400/35 text-amber-400 font-mono text-xs font-black flex items-center justify-center shrink-0 z-10 shadow-md">
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                        <p className="text-sm text-zinc-200 leading-relaxed pt-1.5 font-medium">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </Reveal>
              )}

              <Reveal delay={120} className="space-y-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                    <Sparkles className="w-3.5 h-3.5" /> Measured Outcomes
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mt-1.5">
                    Key Benefits For Your Solar Plant
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3.5">
                  {service.benefits.map((ben, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/20 flex items-start gap-3.5 hover:border-emerald-400/40 transition"
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-sm text-zinc-200 leading-relaxed font-medium pt-0.5">{ben}</p>
                    </div>
                  ))}
                </div>

                {service.warrantyText && (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-400/[0.08] via-[#111115] to-emerald-500/[0.06] border border-amber-400/30 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-6 h-6 text-amber-400" />
                    </div>
                    <div>
                      <div className="text-[11px] uppercase font-black tracking-wider text-amber-300">
                        SolarShineX Service Guarantee
                      </div>
                      <p className="text-sm font-bold text-white mt-0.5">{service.warrantyText}</p>
                    </div>
                  </div>
                )}
              </Reveal>
            </div>
          </section>
        )}

        {/* INTERACTIVE SECTIONS VAULT */}
        {service.interactiveSections.length > 0 && activeSection && (
          <section className="py-14 sm:py-20 bg-[#0b0b0f] border-b border-white/[0.06]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="text-center max-w-3xl mx-auto space-y-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  <Layers className="w-3.5 h-3.5" /> Interactive Technology Breakdown
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  Inside the Equipment &amp; Proof Telemetry
                </h2>
              </div>

              {/* Switcher Tabs */}
              <div className="flex flex-wrap justify-center gap-2.5">
                {service.interactiveSections.map((sec, idx) => {
                  const isActiveTab = idx === activeTab;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveTab(idx)}
                      className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition flex items-center gap-2 ${
                        isActiveTab
                          ? "bg-amber-400 text-black border-amber-400 shadow-lg shadow-amber-400/20"
                          : "bg-white/[0.04] text-zinc-300 border-white/10 hover:border-amber-400/40 hover:text-white"
                      }`}
                    >
                      <span className="font-mono opacity-75">0{idx + 1}</span>
                      <span>{sec.title || `Module ${idx + 1}`}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Section Card */}
              <div className="glass-card rounded-3xl border border-white/[0.09] bg-[#0e0e13]/95 p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6">
                  <div className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#08080a] aspect-[16/10] relative">
                    {activeSection.videoUrl ? (
                      <video
                        key={activeSection.videoUrl}
                        src={activeSection.videoUrl}
                        poster={activeSection.imageUrl || undefined}
                        controls
                        muted
                        autoPlay
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : activeSection.imageUrl ? (
                      <img
                        src={activeSection.imageUrl}
                        alt={activeSection.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs">
                        Engineering Visual Preview
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-5">
                  <div>
                    {activeSection.subtitle && (
                      <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                        {activeSection.subtitle}
                      </div>
                    )}
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {activeSection.title}
                    </h3>
                    <p className="text-sm text-zinc-300 leading-relaxed mt-2.5">
                      {activeSection.description}
                    </p>
                  </div>

                  {activeSection.points && activeSection.points.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {activeSection.points.map((pt, pIdx) => (
                        <span
                          key={pIdx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-semibold text-zinc-200"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          {pt}
                        </span>
                      ))}
                    </div>
                  )}

                  {activeSection.specs && activeSection.specs.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {activeSection.specs.map((sp, spIdx) => (
                        <div
                          key={spIdx}
                          className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2"
                        >
                          <span className="text-xs text-zinc-400 font-medium">{sp.label}</span>
                          <span className="text-xs font-black text-emerald-400">{sp.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* BEFORE & AFTER TRANSFORMATION (Only renders if Admin uploaded photos) */}
        {service.beforeAfterItems && service.beforeAfterItems.length > 0 && (
          <BeforeAfterComparator
            items={service.beforeAfterItems}
            serviceTitle={service.title}
          />
        )}

        {/* PACKAGES & PRICING SECTION */}
        {service.packages.length > 0 && (
          <section id="packages" className="py-14 sm:py-20 bg-[#08080a] border-b border-white/[0.06]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  Transparent Packages
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  Choose Your <span className="gold-gradient-text">Service Tier</span>
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Instant upfront pricing calibrated to rooftop kW array size with zero hidden fees.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {service.packages.map((pkg, pIdx) => (
                  <div
                    key={pIdx}
                    className={`rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 relative ${
                      pkg.recommended
                        ? "border-2 border-amber-400 bg-gradient-to-b from-amber-400/[0.09] via-[#111115] to-[#08080a] shadow-2xl shadow-amber-400/10"
                        : "border border-white/[0.08] bg-[#0e0e12]/90 hover:border-white/20"
                    }`}
                  >
                    {pkg.recommended && (
                      <div className="absolute -top-3.5 left-6 px-3.5 py-1 rounded-full bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider shadow-md flex items-center gap-1">
                        <Star className="w-3 h-3 fill-black" /> Most Recommended
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <h3 className="text-lg font-black text-white">{pkg.title}</h3>
                        {pkg.duration && (
                          <div className="text-xs text-zinc-400 mt-0.5 font-medium">{pkg.duration}</div>
                        )}
                      </div>

                      <div className="text-3xl sm:text-4xl font-black text-amber-400 tracking-tight">
                        {pkg.price}
                      </div>

                      <ul className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                        {pkg.features.map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-200">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenBooking(pkg.title, pkg.price)}
                      className={`mt-7 w-full py-3.5 rounded-2xl text-xs font-black tracking-wide uppercase transition flex items-center justify-center gap-2 ${
                        pkg.recommended
                          ? "ssx-sheen bg-amber-400 hover:bg-amber-300 text-black shadow-lg shadow-amber-400/20"
                          : "bg-white/[0.06] hover:bg-amber-400 hover:text-black text-white border border-white/10"
                      }`}
                    >
                      <span>Book Package</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQS SECTION */}
        {service.faqs.length > 0 && (
          <section className="py-14 sm:py-20 bg-[#08080a] border-b border-white/[0.06]">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="text-center space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  Engineering Q&amp;A
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="space-y-3">
                {service.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border transition overflow-hidden ${
                        isOpen
                          ? "border-amber-400/40 bg-[#111116]"
                          : "border-white/[0.08] bg-[#0e0e12]/75 hover:border-white/20"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="text-sm sm:text-base font-bold text-white">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-amber-400 shrink-0 transition-transform duration-300 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 text-xs sm:text-sm text-zinc-300 leading-relaxed border-t border-white/[0.07] pt-3">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* RELATED SERVICES (Mobile Touch Slider + Desktop Grid) */}
        {relatedServices.length > 0 && (
          <section className="py-14 sm:py-16 bg-[#0b0b0f]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                    Explore More
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                    Other Dynamic Solar Services
                  </h2>
                </div>
                <Link
                  href="/#services"
                  className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 shrink-0"
                >
                  All Services <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory gap-4 md:gap-5 px-5 md:px-0 pb-3 md:pb-0 -mx-4 md:mx-0 touch-pan-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {relatedServices.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/services/${rel.slug}`}
                    className="w-[76vw] max-w-[290px] md:w-auto md:max-w-none shrink-0 snap-center group rounded-2xl border border-white/[0.08] bg-[#101015] hover:border-amber-400/45 overflow-hidden flex flex-col justify-between transition-all duration-300"
                  >
                    <div>
                      <div className="h-32 bg-[#08080a] relative overflow-hidden border-b border-white/[0.08]">
                        {rel.coverImageUrl ? (
                          <img
                            src={rel.coverImageUrl}
                            alt={rel.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-amber-400/30">
                            <Sparkles className="w-8 h-8" />
                          </div>
                        )}
                      </div>
                      <div className="p-4 space-y-1.5">
                        {rel.badge && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                            {rel.badge}
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition line-clamp-2">
                          {rel.title}
                        </h3>
                        <p className="text-xs text-zinc-400 line-clamp-2">
                          {rel.shortDesc || rel.tagline || rel.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-4 flex items-center justify-between text-xs font-bold text-zinc-300">
                      <span>{rel.price ? `From ₹${rel.price}` : "Custom"}</span>
                      <span className="text-amber-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                        Explore <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialService={bookingServiceName}
        initialPrice={bookingPrice}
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
