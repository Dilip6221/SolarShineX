"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import TimelineSection from "@/components/TimelineSection";
import SolarCommandVault from "@/components/SolarCommandVault";
import { Reveal, AnimatedStat, ScrollProgressBeam } from "@/components/Reveal";
import { SITE_CONTACT } from "@/lib/siteConfig";
import {
  Award,
  ShieldCheck,
  Users,
  TrendingUp,
  Sparkles,
  Droplets,
  Calendar,
  Phone,
  MapPin,
  ArrowRight,
  AlertTriangle,
  RotateCw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";

const COMMITMENT_PILLARS = [
  {
    step: "01",
    title: "Customer First",
    description:
      "Every cleaning slot is planned around your roof access, peak irradiance window, and zero-disruption routine.",
    badge: "98.4% On-Time Arrival",
    icon: Users,
    iconBg: "from-blue-500 to-indigo-600",
    iconGlow: "shadow-[0_12px_28px_rgba(59,130,246,0.35)]",
    hoverBorder: "hover:border-blue-400/45",
    accentBar: "from-blue-400 to-indigo-500",
    badgeText: "text-blue-300",
  },
  {
    step: "02",
    title: "Quality Without Compromise",
    description:
      "Never rushed, never borewell water. Every array receives <30 PPM deionized soft water and soft-bristle precision.",
    badge: "< 30 PPM Lab Verified",
    icon: Award,
    iconBg: "from-emerald-400 to-teal-600",
    iconGlow: "shadow-[0_12px_28px_rgba(16,185,129,0.32)]",
    hoverBorder: "hover:border-emerald-400/45",
    accentBar: "from-emerald-400 to-teal-500",
    badgeText: "text-emerald-300",
  },
  {
    step: "03",
    title: "Safety at Every Step",
    description:
      "Certified technicians operate with EN-361 full-body harnesses, insulated footwear, and non-conductive poles.",
    badge: "₹10 Cr Asset Covered",
    icon: ShieldCheck,
    iconBg: "from-rose-500 to-pink-600",
    iconGlow: "shadow-[0_12px_28px_rgba(244,63,94,0.32)]",
    hoverBorder: "hover:border-rose-400/45",
    accentBar: "from-rose-400 to-pink-500",
    badgeText: "text-rose-300",
  },
  {
    step: "04",
    title: "Long-Term Solar Performance",
    description:
      "Preserve tempered anti-reflective glass coatings, eliminate hotspot stress, and protect 25-year OEM warranties.",
    badge: "100% Warranty Safe",
    icon: Sun,
    iconBg: "from-amber-400 to-orange-500",
    iconGlow: "shadow-[0_12px_28px_rgba(245,158,11,0.36)]",
    hoverBorder: "hover:border-amber-400/50",
    accentBar: "from-amber-400 to-orange-500",
    badgeText: "text-amber-300",
  },
];

const MYTH_CARDS = [
  {
    id: 1,
    mythTitle: "“Monsoon rain washes my panels clean anyway.”",
    factTag: "REALITY: -18% YIELD DROP",
    factHeadline: "Rainwater Leaves Mud Rings & Baked Bird Crust",
    factDesc:
      "Dust mixes with rainwater and dries along bottom aluminum frames, triggering hot-spot heating and string mismatch losses.",
  },
  {
    id: 2,
    mythTitle: "“Borewell water + house wiper works just fine.”",
    factTag: "REALITY: COATING DAMAGE",
    factHeadline: "Hard Water Chalk Permanently Etches Solar Glass",
    factDesc:
      "800+ PPM borewell calcium bakes onto hot solar glass while coarse wipers scratch anti-reflective coatings and risk OEM warranty.",
  },
  {
    id: 3,
    mythTitle: "“All solar panel cleaning teams do the same job.”",
    factTag: "SOLARSHINEX STANDARD",
    factHeadline: "Live TDS Meter + EN-361 Safety + ₹10 Cr Cover",
    factDesc:
      "Every visit logs verified <30 PPM water purity, before/after photos, and pre/post kW generation proof right inside your portal.",
  },
];

export default function AboutPage() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedCapacity, setSelectedCapacity] = useState(5);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    phone: string;
    name: string;
    role: string;
    email?: string | null;
    address?: string;
  } | null>(null);

  // Interactive Lab States
  const [waterMode, setWaterMode] = useState<"TAP" | "DM">("DM");
  const [comparePos, setComparePos] = useState(55);
  const [flippedMyths, setFlippedMyths] = useState<Record<number, boolean>>({});
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) setCurrentUser(parsed);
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

  const updateSliderFromClientX = (clientX: number) => {
    if (!sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setComparePos(Math.min(92, Math.max(8, Math.round(pct))));
  };

  const heroMetrics = [
    {
      label: "Panels Restored",
      target: 50000,
      suffix: "+",
      formatLocale: true,
      icon: Sparkles,
    },
    {
      label: "Active Plant AMC",
      target: 15,
      suffix: "+ MW",
      icon: TrendingUp,
    },
    {
      label: "Pure Water TDS",
      target: 30,
      prefix: "< ",
      suffix: " PPM",
      icon: Droplets,
    },
    {
      label: "Asset Liability Cover",
      target: 10,
      prefix: "₹",
      suffix: " Cr",
      icon: ShieldCheck,
    },
  ];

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
        {/* 1. CINEMATIC VIDEO HERO + GLOWING BENTO STRIP */}
        <section className="relative w-full py-20 sm:py-28 overflow-hidden border-b border-white/[0.08]">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <video
              src="/videos/solar-cleaning.mp4"
              poster="/images/hero/05-solarshinex.jpg"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover object-center filter brightness-[0.34] contrast-[1.15]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/90 via-[#070709]/55 to-[#070709]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/85 via-transparent to-[#070709]/85" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
            <Reveal variant="up">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wide bg-black/60 backdrop-blur-md text-amber-300 border border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.25)]">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>SolarShineX Engineering Standard</span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-black text-white tracking-tight leading-[1.08]">
                  Science-First Care For{" "}
                  <span className="italic gold-gradient-text font-sans">
                    Peak Solar Yield
                  </span>
                </h1>

                <p className="text-zinc-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
                  Don&apos;t read a brochure — experience why 15+ MW of residential &amp; industrial arrays trust pure DM water, robotic sweepers, and live telemetry.
                </p>
              </div>
            </Reveal>

            {/* Compact 4-Metric Bento Strip with Animated Count-Up Telemetry */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto">
              {heroMetrics.map((m, i) => {
                const Icon = m.icon;
                return (
                  <Reveal key={i} variant="up" delay={120 + i * 90}>
                    <div className="h-full rounded-2xl bg-black/55 backdrop-blur-xl border border-white/[0.1] hover:border-amber-400/45 p-4 sm:p-5 transition duration-300 hover:-translate-y-1 group ssx-sheen">
                      <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mx-auto text-amber-400 group-hover:scale-110 transition mb-2.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="text-xl sm:text-2xl font-black text-white">
                        <AnimatedStat
                          target={m.target}
                          prefix={m.prefix}
                          suffix={m.suffix}
                          formatLocale={m.formatLocale}
                        />
                      </div>
                      <div className="text-[11px] font-medium text-zinc-400 mt-0.5">{m.label}</div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. COMPANY JOURNEY TIMELINE (Right after Hero — DB-Backed from /api/timeline) */}
        <TimelineSection />

        {/* 3. INTERACTIVE 3D DIAGNOSTIC & YIELD RECOVERY VAULT */}
        <SolarCommandVault
          onBookWithCapacity={(kw) => {
            setSelectedCapacity(kw);
            setBookingOpen(true);
          }}
        />

        {/* 4. INTERACTIVE "TDS WATER REALITY LAB" & LIVE GLASS COMPARISON */}
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 overflow-x-clip">
          <Reveal variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-400/10 text-amber-300 border border-amber-400/25">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Interactive Surface Lab</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                See What Happens On Your{" "}
                <span className="gold-gradient-text">Solar Glass</span>
              </h2>
            </div>

            {/* Interactive Mode Toggle */}
            <div className="inline-flex p-1.5 rounded-2xl bg-[#111117] border border-white/[0.1] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setWaterMode("TAP")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                  waterMode === "TAP"
                    ? "bg-red-500/20 text-red-300 border border-red-500/40 shadow-lg"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Tap Water (850 PPM)</span>
              </button>
              <button
                type="button"
                onClick={() => setWaterMode("DM")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                  waterMode === "DM"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-lg"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>SolarShineX DM (&lt;30 PPM)</span>
              </button>
            </div>
          </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left: Interactive Visual Solar Cell Grid Simulation + Drag Comparison */}
            <Reveal
              variant="left"
              delay={90}
              className="lg:col-span-7 rounded-3xl bg-[#101016] border border-white/[0.09] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-2xl"
            >
              {/* Interactive Before/After Drag Reveal Stage */}
              <div
                ref={sliderTrackRef}
                onPointerDown={(e) => {
                  isDraggingRef.current = true;
                  updateSliderFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isDraggingRef.current) updateSliderFromClientX(e.clientX);
                }}
                onPointerUp={() => {
                  isDraggingRef.current = false;
                }}
                onPointerLeave={() => {
                  isDraggingRef.current = false;
                }}
                className="relative w-full h-64 sm:h-80 rounded-2xl overflow-hidden border border-white/[0.1] select-none touch-none cursor-ew-resize"
              >
                {/* Clean DM Layer (Right / Full Background) */}
                <div className="absolute inset-0">
                  <img
                    src="/images/hero/05-solarshinex.jpg"
                    alt="Crystal Clean Solar Array"
                    className="w-full h-full object-cover filter brightness-[1.08] contrast-[1.08] saturate-[1.15]"
                  />
                  <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-500/90 text-zinc-950 text-[10px] font-black uppercase tracking-wider shadow-lg">
                    SolarShineX DM Wash • +28% Yield
                  </div>
                </div>

                {/* Dusty / Scaled Layer (Left Clipped) */}
                <div
                  style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
                  className="absolute inset-0"
                >
                  <img
                    src="/images/hero/05-solarshinex.jpg"
                    alt="Soiled & Scaled Solar Array"
                    className="w-full h-full object-cover filter brightness-[0.55] sepia-[0.55] contrast-[0.9] blur-[0.6px]"
                  />
                  {/* Simulated Mineral Chalk / Dust Overlay */}
                  <div
                    className="absolute inset-0 opacity-45"
                    style={{
                      backgroundImage:
                        "radial-gradient(rgba(235,220,190,0.45) 1px, transparent 0), radial-gradient(rgba(200,170,130,0.35) 1.5px, transparent 0)",
                      backgroundSize: "18px 18px, 29px 29px",
                      backgroundPosition: "0 0, 9px 11px",
                    }}
                  />
                  <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-red-500/90 text-white text-[10px] font-black uppercase tracking-wider shadow-lg">
                    Soiled / Tap Water Scale
                  </div>
                </div>

                {/* Vertical Divider Handle */}
                <div
                  style={{ left: `${comparePos}%` }}
                  className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.9)] z-20 pointer-events-none"
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center shadow-xl font-black text-xs border-2 border-white">
                    ⇄
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 text-xs text-zinc-400">
                <span>Drag slider to compare soiled scaling vs DM mirror clarity</span>
                <input
                  type="range"
                  min={8}
                  max={92}
                  value={comparePos}
                  onChange={(e) => setComparePos(Number(e.target.value))}
                  aria-label="Comparison slider"
                  className="w-28 sm:w-40 cursor-pointer"
                />
              </div>
            </Reveal>

            {/* Right: Live Telemetry Readout Card synced with Tap Water vs Pure DM Toggle */}
            <Reveal
              variant="right"
              delay={140}
              className={`lg:col-span-5 rounded-3xl p-6 sm:p-7 border transition-all duration-300 flex flex-col justify-between gap-6 shadow-2xl ${
                waterMode === "DM"
                  ? "bg-gradient-to-br from-emerald-950/25 via-[#111118] to-[#0B0B10] border-emerald-500/35"
                  : "bg-gradient-to-br from-red-950/25 via-[#111118] to-[#0B0B10] border-red-500/35"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${
                      waterMode === "DM"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-red-500/15 text-red-300 border-red-500/30"
                    }`}
                  >
                    {waterMode === "DM" ? "Pure RO+DI Standard" : "High-Risk Borewell / Tap"}
                  </span>
                  <span className="font-mono text-lg font-black text-white">
                    {waterMode === "DM" ? "18 PPM" : "850 PPM"}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-white leading-snug">
                  {waterMode === "DM"
                    ? "100% Optical Clarity & Factory Coating Protection"
                    : "Chalky Calcium Scaling & Micro-Scratch Burns"}
                </h3>

                {/* Animated Progress / Impact Bars */}
                <div className="space-y-3.5 pt-2">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-zinc-400">Glass Light Transmission</span>
                      <span className={waterMode === "DM" ? "text-emerald-400" : "text-red-400"}>
                        {waterMode === "DM" ? "99.8%" : "68.0%"}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          waterMode === "DM" ? "w-[99%] bg-emerald-400" : "w-[68%] bg-red-400"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-zinc-400">Daily Power Generation</span>
                      <span className={waterMode === "DM" ? "text-amber-300" : "text-red-400"}>
                        {waterMode === "DM" ? "100% Peak Output" : "-28% Output Loss"}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          waterMode === "DM" ? "w-full bg-amber-400" : "w-[72%] bg-red-500"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.08] text-xs">
                <div className="p-3 rounded-2xl bg-black/40 border border-white/[0.06]">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold">AR Coating</div>
                  <div
                    className={`font-bold mt-0.5 ${
                      waterMode === "DM" ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {waterMode === "DM" ? "100% Preserved" : "Scratched / Dulled"}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-black/40 border border-white/[0.06]">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold">OEM Warranty</div>
                  <div
                    className={`font-bold mt-0.5 ${
                      waterMode === "DM" ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {waterMode === "DM" ? "Verified Safe" : "At Risk"}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 5. OUR COMMITMENT — WHAT DRIVES US (Luxury 4-Pillar Standard) */}
        <section className="relative py-20 sm:py-24 bg-[#0B0B10] border-y border-white/[0.06] overflow-x-clip">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[220px] rounded-full bg-amber-500/[0.06] blur-[120px] animate-ssx-orb"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <Reveal variant="up">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.2em] bg-amber-400/10 text-amber-300 border border-amber-400/25 shadow-lg">
                <span>Our Commitment</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-editorial font-bold text-white tracking-tight">
                What{" "}
                <span className="italic gold-gradient-text font-sans font-black">
                  Drives Us
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Four unbreakable engineering &amp; safety pledges behind every rooftop we maintain.
              </p>
            </div>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {COMMITMENT_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <Reveal key={pillar.step} variant="up" delay={idx * 90}>
                    <div
                      className={`h-full group relative rounded-3xl bg-gradient-to-b from-[#14141D] via-[#101017] to-[#0A0A0E] border border-white/[0.08] ${pillar.hoverBorder} p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-300 hover:-translate-y-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.85)] ssx-sheen`}
                    >
                    {/* Top Row: Signature Gradient Squircle + Ordinal */}
                    <div className="space-y-5">
                      <div className="flex items-start justify-between">
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${pillar.iconBg} ${pillar.iconGlow} flex items-center justify-center text-white border border-white/25 group-hover:scale-110 transition-transform duration-300`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-mono text-xs font-black text-zinc-600 group-hover:text-zinc-400 transition-colors">
                          {pillar.step}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-lg font-extrabold text-white tracking-tight leading-snug">
                          {pillar.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed">
                          {pillar.description}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Proof Bar */}
                    <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <span className={`text-[11px] font-bold ${pillar.badgeText}`}>
                        {pillar.badge}
                      </span>
                      <span
                        className={`w-6 h-1 rounded-full bg-gradient-to-r ${pillar.accentBar} opacity-70 group-hover:w-10 group-hover:opacity-100 transition-all duration-300`}
                      />
                    </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. INTERACTIVE TAP-TO-REVEAL MYTH VS REALITY CARDS */}
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 overflow-x-clip">
          <Reveal variant="up">
          <div className="text-center max-w-xl mx-auto space-y-2.5">
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Solar Myth vs{" "}
              <span className="gold-gradient-text">Engineering Fact</span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Tap any card below to flip &amp; reveal what actually happens on rooftop solar plants.
            </p>
          </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MYTH_CARDS.map((card, idx) => {
              const revealed = !!flippedMyths[card.id];
              return (
                <Reveal key={card.id} variant="up" delay={idx * 100}>
                  <button
                    type="button"
                    onClick={() =>
                      setFlippedMyths((prev) => ({ ...prev, [card.id]: !revealed }))
                    }
                    className={`w-full h-full rounded-3xl p-6 sm:p-7 border text-left transition-all duration-300 min-h-[220px] flex flex-col justify-between gap-5 cursor-pointer group hover:-translate-y-1 ssx-sheen ${
                      revealed
                        ? "bg-gradient-to-br from-amber-950/30 via-[#14141C] to-[#0D0D13] border-amber-400/50 shadow-[0_15px_40px_rgba(245,158,11,0.12)]"
                        : "bg-[#111117] border-white/[0.08] hover:border-white/25"
                    }`}
                  >
                  {!revealed ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-white/[0.06] text-zinc-300 text-[10px] font-bold uppercase tracking-wider">
                          Common Myth #{card.id}
                        </span>
                        <RotateCw className="w-4 h-4 text-amber-400 group-hover:rotate-90 transition-transform" />
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                        {card.mythTitle}
                      </h3>
                      <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <span>Tap to reveal engineering truth</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-black uppercase tracking-wider">
                          {card.factTag}
                        </span>
                        <RotateCw className="w-4 h-4 text-zinc-400" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-base sm:text-lg font-black text-white leading-snug">
                          {card.factHeadline}
                        </h3>
                        <p className="text-xs text-zinc-300 leading-relaxed">
                          {card.factDesc}
                        </p>
                      </div>
                    </>
                  )}
                  </button>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* 7. HQ & CONVERSION CTA */}
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
          <Reveal variant="scale">
            <div className="rounded-3xl bg-gradient-to-br from-[#14141C] via-[#101016] to-[#0B0B0F] border border-white/[0.1] p-7 sm:p-11 flex flex-col lg:flex-row lg:items-center justify-between gap-7 shadow-2xl ssx-sheen">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>HQ: 36, Bhagyoday Society, Thakkarbapanagar, Ahmedabad, Gujarat</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Experience Precision Cleaning{" "}
                <span className="gold-gradient-text">On Your Roof</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setBookingOpen(true)}
                className="btn-luxury-primary px-6 py-3.5 text-xs tracking-wider"
              >
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Book Instant Cleaning</span>
              </button>

              <Link
                href="/contact"
                className="btn-luxury-secondary px-6 py-3.5 text-xs tracking-wider"
              >
                <span>Contact Team</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
              </Link>

              <a
                href={SITE_CONTACT.phoneTelHref}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-xs font-bold text-zinc-200 transition"
              >
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>{SITE_CONTACT.phoneSpaced}</span>
              </a>
            </div>
            </div>
          </Reveal>
        </section>
      </main>

      <Footer />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialService="ONE_TIME_CLEANING"
        initialPrice={999}
        initialCapacity={selectedCapacity}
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
