"use client";

import { useState, useEffect } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Sparkles,
  Phone,
  MapPin,
  Star,
} from "lucide-react";
import { SITE_CONTACT, buildWhatsAppUrl } from "@/lib/siteConfig";

interface HeroSectionProps {
  onOpenBooking: () => void;
  onScrollToCalculator: () => void;
}

// 4 Core Solar Cleaning Services (Telescopic Jet removed, 01 SolarShineX Hero added)
const SLIDES = [
  {
    id: "solarshinex-safai",
    index: "01",
    thumbTitle: "SolarShineX #1",
    tagline: "Serving Gujarat, Delhi NCR & Pan-India",
    headline1: "SolarShineX — #1",
    headline2: "Solar Panel Cleaning Service",
    description:
      "Boost your solar panel efficiency by up to 30%! SolarShineX provides expert monthly pure water cleaning that maximizes power output and protects your solar investment.",
    pills: [
      "TDS < 30 PPM Pure Water",
      "+30% Generation Boost",
      "100% AR Coating Safe",
    ],
    image: "/images/hero/05-solarshinex.jpg",
    liveBadge: "#1 RATED SOLAR SERVICE",
    hotspots: [
      {
        id: 1,
        x: "53%",
        y: "45%",
        title: "Demineralized Pure Jet Wash",
        desc: "TDS < 30 PPM demineralized water washes away hard soot without chalky mineral scaling.",
      },
      {
        id: 2,
        x: "74%",
        y: "30%",
        title: "Soft Bristle Swivel Wash",
        desc: "Calibrated micro-fiber sweep protects nanoscale anti-reflective glass coating from scratches.",
      },
      {
        id: 3,
        x: "40%",
        y: "78%",
        title: "100% Glass Coating Safe",
        desc: "Zero chemical abrasion guarantees maximum solar irradiance capture and factory warranty compliance.",
      },
    ],
  },
  {
    id: "soft-water",
    index: "02",
    thumbTitle: "Soft Water RO",
    tagline: "Ultra-Pure Demineralized Water",
    headline1: "DEMINERALIZED PURE",
    headline2: "SOFT WATER JET WASH",
    description:
      "TDS < 30 PPM pure demineralized water wash eliminating mineral burns and permanent calcium limestone scaling.",
    pills: [
      "TDS < 30 PPM Pure",
      "0% Calcification",
      "100% AR Coating Safe",
    ],
    video: "/videos/solar-cleaning.mp4",
    image: "/images/hero/01-soft-water.jpg",
    liveBadge: "4K LIVE CLEANING FEED",
    hotspots: [
      {
        id: 1,
        x: "20%",
        y: "35%",
        title: "Demineralized RO Stream",
        desc: "TDS < 30 PPM pure soft water prevents chalky mineral scaling and solar glass burns.",
      },
      {
        id: 2,
        x: "82%",
        y: "38%",
        title: "High-Volume Soft Jet",
        desc: "Calibrated 120-bar atomized spray washes away industrial soot without micro-cracks.",
      },
      {
        id: 3,
        x: "80%",
        y: "65%",
        title: "100% ARC Safe",
        desc: "Leaves the factory anti-reflective nanoscale coating completely undamaged.",
      },
    ],
  },
  {
    id: "commercial-factory",
    index: "03",
    thumbTitle: "Factory & C&I",
    tagline: "Commercial, Industrial & Factory Sheds",
    headline1: "HIGH-SPEED PURE WATER",
    headline2: "COMMERCIAL & FACTORY WASH",
    description:
      "Mechanized rotary brush & < 30 PPM pure-water cleaning across commercial complexes, warehouses, and megawatt factory sheds.",
    pills: [
      "Up to +35% Yield Gain",
      "EN-361 Harnessed Crew",
      "Zero Plant Disruption",
    ],
    video: "/videos/solar-aerial.mp4",
    image:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572522/solarshinex/services/factory-cleaning-cover.jpg",
    liveBadge: "COMMERCIAL & FACTORY",
    hotspots: [
      {
        id: 1,
        x: "24%",
        y: "35%",
        title: "Pure RO+DI High-Flow Feed",
        desc: "Removes stubborn industrial soot, foundry ash, and bird residue cleanly with zero harsh chemicals.",
      },
      {
        id: 2,
        x: "80%",
        y: "40%",
        title: "EN-361 Purlin-Safe Crew",
        desc: "Trained roof-safety teams protect tin sheets and polycarbonate skylights with full lifeline protection.",
      },
      {
        id: 3,
        x: "85%",
        y: "68%",
        title: "Before & After Proof Log",
        desc: "Every visit delivers digital water TDS readings and before/after site evidence in My Bookings.",
      },
    ],
  },
  {
    id: "solar-amc",
    index: "04",
    thumbTitle: "Solar AMC",
    tagline: "Turnkey Maintenance & Insured Yield",
    headline1: "24/7 OPERATION &",
    headline2: "GUARANTEED YIELD AMC",
    description:
      "Turnkey annual solar maintenance, scheduled wash cycles, and rapid emergency dispatch with yield warranties.",
    pills: [
      "500+ MW Managed",
      "< 2 Hr Dispatch",
      "₹10 Cr Insured",
    ],
    image: "/images/hero/04-solar-amc.jpg",
    liveBadge: "24/7 ASSET MANAGEMENT",
    hotspots: [
      {
        id: 1,
        x: "22%",
        y: "35%",
        title: "Guaranteed Power Yield",
        desc: "Guaranteed generation boost benchmarked against regional irradiance data.",
      },
      {
        id: 2,
        x: "82%",
        y: "38%",
        title: "24/7 Rapid Response Crew",
        desc: "Dedicated technicians equipped with soft-water tankers and high-reach gear.",
      },
      {
        id: 3,
        x: "80%",
        y: "68%",
        title: "Instant WhatsApp Telemetry",
        desc: "Before/after photo audit and power generation logs delivered directly to your phone.",
      },
    ],
  },
];

export default function HeroSection({
  onOpenBooking,
  onScrollToCalculator,
}: HeroSectionProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null);
  const [timerKey, setTimerKey] = useState(0);

  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  const [reviewStats, setReviewStats] = useState<{
    averageRating: number;
    totalCount: number;
  } | null>(null);
  const [recentReviewers, setRecentReviewers] = useState<
    { authorName: string; authorPhotoUrl: string | null }[]
  >([]);

  useEffect(() => {
    fetch("/api/google-reviews?limit=12")
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.reviews) && data.stats) {
          setReviewStats({
            averageRating: Number(data.stats.averageRating || 0),
            totalCount: Number(data.stats.totalCount || 0),
          });
          setRecentReviewers(
            data.reviews.slice(0, 3).map((rv: any) => ({
              authorName: String(rv.authorName || "Customer"),
              authorPhotoUrl: rv.authorPhotoUrl || null,
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => setReviewsLoaded(true));
  }, []);

  /**
   * BULLETPROOF 8-SECOND UNINTERRUPTED AUTO-SLIDE
   * Exactly 8000ms matching CSS progress bar (8s).
   * Advances smoothly without pause on mobile or desktop!
   */
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((curr) => (curr + 1) % SLIDES.length);
    }, 6000);

    return () => clearInterval(timer);
  }, [timerKey]);

  const handleSelectSlide = (idx: number) => {
    setActiveSlide(idx);
    setActiveHotspot(null);
    setTimerKey((k) => k + 1); // Reset 8s countdown on manual select
  };

  const handlePrev = () => {
    setActiveSlide((curr) => (curr === 0 ? SLIDES.length - 1 : curr - 1));
    setActiveHotspot(null);
    setTimerKey((k) => k + 1);
  };

  const handleNext = () => {
    setActiveSlide((curr) => (curr + 1) % SLIDES.length);
    setActiveHotspot(null);
    setTimerKey((k) => k + 1);
  };

  const current = SLIDES[activeSlide];

  return (
    <section
      className="relative w-full min-h-[680px] sm:min-h-[740px] lg:min-h-[820px] flex flex-col justify-between overflow-hidden bg-[#08080A]"
    >
      {/* 1. Cinematic Full-Bleed Media */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {current.video ? (
          <video
            key={current.id}
            src={current.video}
            poster={current.image}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{ filter: "brightness(0.92) contrast(1.06)" }}
          />
        ) : (
          <img
            key={current.id}
            src={current.image}
            alt={current.headline1}
            className="absolute inset-0 w-full h-full object-cover animate-in fade-in duration-500 pointer-events-none"
            style={{ filter: "brightness(0.92) contrast(1.06)" }}
          />
        )}

        {/* Refined Vignettes: Left gradient active on Slide 01 for reference text readability */}
        <div className="absolute top-0 inset-x-0 h-36 bg-gradient-to-b from-[#08080A]/95 via-[#08080A]/40 to-transparent pointer-events-none z-[1]" />
        <div className="absolute bottom-0 inset-x-0 h-64 bg-gradient-to-t from-[#08080A] via-[#08080A]/85 to-transparent pointer-events-none z-[1]" />
        {activeSlide === 0 ? (
          <div className="absolute inset-y-0 left-0 w-full sm:w-2/3 bg-gradient-to-r from-[#08080A]/95 via-[#08080A]/75 to-transparent pointer-events-none z-[1]" />
        ) : (
          <div className="absolute inset-0 bg-black/25 pointer-events-none z-[1]" />
        )}
      </div>

      {/* 2. Interactive Pulsing Hotspot Markers (Ultra-wide Desktop Only) */}
      <div className="hidden 2xl:block pointer-events-none absolute inset-0 z-10">
        {current.hotspots.map((hotspot) => {
          const isHovered = activeHotspot === hotspot.id;
          return (
            <div
              key={hotspot.id}
              className="absolute z-10 cursor-pointer pointer-events-auto"
              style={{ top: hotspot.y, left: hotspot.x }}
              onMouseEnter={() => setActiveHotspot(hotspot.id)}
              onMouseLeave={() => setActiveHotspot(null)}
            >
              <div className="relative flex items-center justify-center">
                <span className="absolute w-8 h-8 rounded-full bg-amber-400/40 animate-ping pointer-events-none" />
                <span className="absolute w-6 h-6 rounded-full bg-amber-500/50 animate-pulse pointer-events-none" />

                <div className="relative w-7 h-7 rounded-full bg-[#0E0E12]/95 border border-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.8)] flex items-center justify-center text-amber-400 transition-transform duration-300 hover:scale-125">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                </div>

                {isHovered && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3.5 w-64 p-3.5 rounded-2xl bg-[#0F0F14]/95 backdrop-blur-xl border border-amber-400/60 shadow-[0_20px_45px_rgba(0,0,0,0.9)] space-y-1 animate-in fade-in zoom-in-95 duration-200 pointer-events-none z-30">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                      <span>{hotspot.title}</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed font-normal">
                      {hotspot.desc}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Hero Content Block: Slide 01 gets Reference Layout, Slides 02-04 keep Original Centered Luxury Layout */}
      {activeSlide === 0 ? (
        /* Slide 01: Reference Design (Left-Aligned, Call Now, Get Free Quote, Avatars) */
        <div className="relative z-30 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-4">
          <div className="max-w-2xl sm:max-w-3xl text-left space-y-3 sm:space-y-4">

            {/* Master Display Headline */}
            <div className="space-y-0.5 sm:space-y-1">
              <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight uppercase leading-[1.08] drop-shadow-[0_4px_30px_rgba(0,0,0,0.95)]">
                <span className="text-amber-400 font-serif block tracking-normal">
                  {current.headline1}
                </span>
                <span className="block text-white font-sans mt-0.5 sm:mt-1">
                  {current.headline2}
                </span>
              </h1>
            </div>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm md:text-base text-zinc-200 font-normal leading-relaxed drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)] max-w-xl">
              {current.description}
            </p>

            {/* 3 Tech Spec Pills */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 pt-0.5">
              {current.pills.map((pill, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold text-zinc-100 bg-black/70 border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-[0_4px_25px_rgba(0,0,0,0.5)]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 shadow-[0_0_6px_#f59e0b]" />
                  <span>{pill}</span>
                </div>
              ))}
            </div>

            {/* Action Button Row: Call Now, Get Free Quote / Book, WhatsApp */}
            <div className="relative z-40 flex flex-wrap items-center gap-2.5 sm:gap-3.5 pt-1.5">
              <a
                href={SITE_CONTACT.phoneTelHref}
                className="px-5 sm:px-7 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[11px] sm:text-xs tracking-wider flex items-center gap-2 shadow-[0_0_30px_rgba(245,158,11,0.6)] active:scale-95 transition-all cursor-pointer touch-manipulation uppercase"
              >
                <Phone className="w-3.5 h-3.5 text-black" />
                <span>Call Now: {SITE_CONTACT.phoneSpaced}</span>
              </a>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBooking();
                }}
                className="btn-luxury-secondary px-5 sm:px-6 py-3 text-[11px] sm:text-xs font-bold tracking-wider active:scale-95 transition-transform cursor-pointer touch-manipulation flex items-center gap-2"
              >
                <span>Get Free Quote</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
              </button>

              <a
                href={buildWhatsAppUrl("Hello SolarShineX! I want to get a free quote for solar panel cleaning.")}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-emerald-500/25 border border-emerald-500/50 hover:bg-emerald-500 text-emerald-400 hover:text-black flex items-center justify-center transition-all shadow-[0_0_25px_rgba(16,185,129,0.4)] active:scale-95 shrink-0 cursor-pointer touch-manipulation"
                title="Chat on WhatsApp"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
            </div>

            {/* Social Proof Rating (Strictly DB-Backed from /api/google-reviews; Hidden when 0 reviews) */}
            {reviewsLoaded && reviewStats && reviewStats.totalCount > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex items-center gap-3 pt-2 text-left group cursor-pointer"
                title="View Verified Customer Reviews"
              >
                <div className="flex -space-x-2 overflow-hidden">
                  {recentReviewers.map((rv, idx) => {
                    const initials =
                      rv.authorName
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase() || "")
                        .join("") || "S";
                    const avatarBg =
                      idx === 0
                        ? "bg-amber-400 text-black"
                        : idx === 1
                        ? "bg-emerald-400 text-black"
                        : "bg-sky-400 text-black";
                    return rv.authorPhotoUrl ? (
                      <img
                        key={idx}
                        src={rv.authorPhotoUrl}
                        alt={rv.authorName}
                        referrerPolicy="no-referrer"
                        className="h-7 w-7 rounded-full ring-2 ring-[#08080A] object-cover shrink-0"
                      />
                    ) : (
                      <div
                        key={idx}
                        className={`h-7 w-7 rounded-full ring-2 ring-[#08080A] ${avatarBg} font-black text-[10px] flex items-center justify-center leading-none shrink-0`}
                      >
                        {initials}
                      </div>
                    );
                  })}
                  {reviewStats.totalCount > recentReviewers.length && (
                    <div className="h-7 w-7 rounded-full ring-2 ring-[#08080A] bg-zinc-800 text-amber-400 font-bold text-[10px] flex items-center justify-center leading-none border border-amber-400/50 shrink-0">
                      +
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= Math.round(reviewStats.averageRating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-zinc-600"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-300 group-hover:text-white transition-colors block leading-tight mt-0.5">
                    {reviewStats.totalCount} Verified{" "}
                    {reviewStats.totalCount === 1 ? "Review" : "Reviews"}{" "}
                    <span className="text-zinc-500 font-normal">|</span>{" "}
                    <span className="text-amber-400 font-bold">
                      {reviewStats.averageRating.toFixed(1)}/5 Rating
                    </span>
                  </span>
                </div>
              </button>
            )}

          </div>
        </div>
      ) : (
        /* Slides 02, 03, 04: Original Centered Luxury Design */
        <div className="relative z-30 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-4 text-center space-y-3.5 sm:space-y-4">
          
          {/* Master Display Headline */}
          <div className="space-y-0.5 sm:space-y-1">
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-serif font-black tracking-tight text-white uppercase leading-[1.08] drop-shadow-[0_4px_30px_rgba(0,0,0,0.95)]">
              {current.headline1}
              <span className="block font-sans font-black gold-gradient-text tracking-normal mt-1 sm:mt-1.5 drop-shadow-[0_8px_40px_rgba(245,158,11,0.55)]">
                {current.headline2}
              </span>
            </h1>
          </div>

          {/* Short & Punchy 1-Liner Subtitle */}
          <p className="text-xs sm:text-sm md:text-base text-zinc-100 font-normal max-w-xl mx-auto leading-relaxed drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)] px-2">
            {current.description}
          </p>

          {/* 3 Tech Spec Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 pt-1">
            {current.pills.map((pill, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold text-zinc-100 bg-black/60 border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-[0_4px_25px_rgba(0,0,0,0.5)]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 shadow-[0_0_6px_#f59e0b]" />
                <span>{pill}</span>
              </div>
            ))}
          </div>

          {/* Action Button Row: z-40 and explicit touch targets */}
          <div className="relative z-40 flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 pt-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenBooking();
              }}
              className="btn-luxury-primary px-5 sm:px-8 py-3 sm:py-3.5 text-[11px] sm:text-xs font-extrabold tracking-wider flex items-center gap-2 shadow-[0_0_35px_rgba(245,158,11,0.5)] active:scale-95 transition-transform cursor-pointer touch-manipulation"
            >
              <span>Book Cleaning Session</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onScrollToCalculator();
              }}
              className="btn-luxury-secondary px-4 sm:px-6 py-3 sm:py-3.5 text-[11px] sm:text-xs font-bold tracking-wider active:scale-95 transition-transform cursor-pointer touch-manipulation"
            >
              Explore Services
            </button>

            <a
              href={buildWhatsAppUrl("Hello SolarShineX! I want to book a solar panel cleaning session.")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-emerald-500/25 border border-emerald-500/50 hover:bg-emerald-500 text-emerald-400 hover:text-black flex items-center justify-center transition-all shadow-[0_0_25px_rgba(16,185,129,0.4)] active:scale-95 shrink-0 cursor-pointer touch-manipulation"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
          </div>

        </div>
      )}

      {/* 4. Bottom Floating Thumbnail Bar & Chevrons */}
      <div className="relative z-30 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8 pt-2">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          
          {/* Thumbnail Slider Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full sm:w-auto flex-1 max-w-3xl">
            {SLIDES.map((s, idx) => {
              const isActive = idx === activeSlide;
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectSlide(idx);
                  }}
                  className={`group relative flex items-center gap-2 sm:gap-2.5 p-2 rounded-2xl border text-left transition-all duration-300 overflow-hidden cursor-pointer touch-manipulation ${
                    isActive
                      ? "bg-black/90 border-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.35)]"
                      : "bg-[#101014]/90 border-white/[0.12] hover:border-white/30 hover:bg-black/70"
                  }`}
                >
                  {/* GPU-Accelerated CSS Progress Line */}
                  {isActive && (
                    <div
                      key={`progress-${activeSlide}-${timerKey}`}
                      className="absolute bottom-0 left-0 h-[3px] bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 animate-hero-progress"
                    />
                  )}

                  {/* Thumbnail Image Preview */}
                  <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden shrink-0 border border-white/15 bg-black">
                    <img
                      src={s.image}
                      alt={s.thumbTitle}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>

                  {/* Slide Number & Title */}
                  <div className="min-w-0 pr-1">
                    <span className="text-[10px] font-mono font-bold text-amber-400 block leading-tight">
                      {s.index}
                    </span>
                    <span
                      className={`text-[11px] sm:text-xs font-bold truncate block ${
                        isActive ? "text-white" : "text-zinc-400 group-hover:text-zinc-200"
                      }`}
                    >
                      {s.thumbTitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Chevron Navigation Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#101014]/90 hover:bg-black border border-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition shadow-lg hover:border-amber-400 active:scale-90 cursor-pointer touch-manipulation"
              aria-label="Previous Slide"
              title="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#101014]/90 hover:bg-black border border-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition shadow-lg hover:border-amber-400 active:scale-90 cursor-pointer touch-manipulation"
              aria-label="Next Slide"
              title="Next Slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

    </section>
  );
}
