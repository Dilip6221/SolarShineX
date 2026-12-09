"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Droplets,
  ThermometerSun,
  Activity,
  ShieldCheck,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Zap,
  Wrench,
  Sun,
  Award,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { Reveal } from "@/components/Reveal";
import type { RichServicePayload } from "@/lib/serviceContent";

export type DynamicService = RichServicePayload;

interface ServicesSectionProps {
  onBookService: (serviceName: string) => void;
}

export function resolveServiceIcon(iconName: string) {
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
    case "Sparkles":
      return Sparkles;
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

function ServiceCard({
  srv,
  onBookService,
}: {
  srv: RichServicePayload;
  onBookService: (serviceName: string) => void;
}) {
  const IconComponent = resolveServiceIcon(srv.icon);
  const iconColor = srv.iconColor || "text-amber-400";

  return (
    <div className="glass-card ssx-sheen h-full rounded-3xl overflow-hidden border border-white/[0.08] hover:border-amber-400/50 transition-all duration-300 group flex flex-col justify-between bg-[#0e0e12]/90 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/70">
      <div>
        <Link
          href={`/services/${srv.slug}`}
          className="block relative h-56 sm:h-60 xl:h-64 bg-[#08080a] overflow-hidden border-b border-white/[0.08]"
        >
          {srv.coverImageUrl ? (
            <img
              src={srv.coverImageUrl}
              alt={srv.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#141418] to-[#08080a]">
              <IconComponent className={`w-12 h-12 opacity-30 ${iconColor}`} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e12] via-black/25 to-transparent" />

          {/* Bottom Telemetry Only: Duration & Starting Price */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px]">
            {srv.duration ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 border border-white/10 text-zinc-200 font-semibold backdrop-blur-md min-w-0 max-w-[60%]">
                <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{srv.duration}</span>
              </span>
            ) : (
              <span />
            )}
            {srv.price ? (
              <span className="px-2.5 py-1 rounded-lg bg-black/80 border border-amber-400/35 text-amber-400 font-black backdrop-blur-md shrink-0 whitespace-nowrap">
                From ₹{srv.price.toLocaleString("en-IN")}
              </span>
            ) : null}
          </div>
        </Link>

        {/* Card Body */}
        <div className="p-5 sm:p-6 pb-4">
          <Link href={`/services/${srv.slug}`} className="block">
            <h3 className="text-lg sm:text-xl font-black text-white mb-2 group-hover:text-amber-300 transition-colors leading-snug">
              {srv.title}
            </h3>
          </Link>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2 mb-4">
            {srv.tagline || srv.shortDesc || srv.description}
          </p>

          {srv.features && srv.features.length > 0 && (
            <div className="space-y-2 border-t border-white/[0.07] pt-3.5">
              {srv.features.slice(0, 3).map((feat, fIdx) => (
                <div key={fIdx} className="flex items-center gap-2 text-xs text-zinc-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{feat}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dual Action Footer */}
      <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 flex items-center gap-2.5 mt-auto">
        <Link
          href={`/services/${srv.slug}`}
          className="flex-1 py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs tracking-wide transition flex items-center justify-center gap-1.5 shadow-lg shadow-amber-400/15"
        >
          <span>Explore Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={() => onBookService(srv.title)}
          className="py-2.5 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-100 font-bold text-xs transition shrink-0"
        >
          Book Now
        </button>
      </div>
    </div>
  );
}

export default function ServicesSection({ onBookService }: ServicesSectionProps) {
  const [services, setServices] = useState<RichServicePayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.services) {
          setServices(data.services);
        }
      })
      .catch((err) => console.error("Failed to load dynamic services:", err))
      .finally(() => setLoading(false));
  }, []);

  const handleMobileScroll = () => {
    const el = sliderRef.current;
    if (!el || services.length === 0) return;
    const cardWidth = el.scrollWidth / services.length;
    if (cardWidth > 0) {
      const idx = Math.round(el.scrollLeft / cardWidth);
      setActiveSlide(Math.max(0, Math.min(services.length - 1, idx)));
    }
  };

  return (
    <section
      id="services"
      className="py-14 sm:py-20 lg:py-28 bg-[#08080a] relative border-t border-white/[0.06] overflow-x-clip"
    >
      {/* Subtle Solar Gold Radial Aura */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[280px] bg-amber-500/[0.06] blur-[120px] rounded-full" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal className="text-center max-w-3xl mx-auto mb-10 sm:mb-16 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-amber-400/20 text-amber-400 text-xs font-bold tracking-wider uppercase">
            <span>Precision Engineering Standards</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
            Why Your Panels Need <span className="gold-gradient-text">Clinical Care</span>
          </h2>
          <p className="text-sm sm:text-lg text-zinc-400">
            Explore procedure videos, interactive telemetry proof, and transparent tier pricing tailored for your plant.
          </p>
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 xl:gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="glass-card rounded-3xl overflow-hidden border border-white/[0.08] bg-[#0e0e12] animate-pulse"
              >
                <div className="h-56 sm:h-60 bg-white/[0.04]" />
                <div className="p-6 space-y-4">
                  <div className="h-5 w-3/4 bg-white/[0.07] rounded" />
                  <div className="h-3 w-full bg-white/[0.04] rounded" />
                  <div className="h-3 w-5/6 bg-white/[0.04] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="py-16 sm:py-20 px-4 flex flex-col items-center justify-center text-center">
            <div className="mb-5 flex items-center justify-center">
              <ShieldAlert className="w-11 h-11 text-red-500 stroke-[1.75]" />
            </div>
            <h3 className="font-cinzel text-2xl sm:text-3xl font-bold tracking-[0.06em] uppercase text-white">
              NO ACTIVE SERVICES FOUND
            </h3>
            <p className="mt-2.5 text-sm sm:text-base text-zinc-400">
              Our solar services are currently being updated.
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE ONLY: Pure Touch-Swipe Horizontal Slider (No Buttons) */}
            <div className="md:hidden">
              <div
                ref={sliderRef}
                onScroll={handleMobileScroll}
                className="flex overflow-x-auto snap-x snap-mandatory gap-4 px-5 pb-4 -mx-4 touch-pan-x scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
              >
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="w-[84vw] max-w-[340px] shrink-0 snap-center"
                  >
                    <ServiceCard srv={srv} onBookService={onBookService} />
                  </div>
                ))}
              </div>

              {services.length > 1 && (
                <div className="flex flex-col items-center gap-2 mt-2">
                  <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
                    {services.map((s, idx) => (
                      <span
                        key={s.id}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === activeSlide
                            ? "w-6 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]"
                            : "w-1.5 bg-white/20"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 font-semibold">
                    Swipe to explore ({activeSlide + 1} / {services.length})
                  </span>
                </div>
              )}
            </div>

            {/* DESKTOP / TABLET ONLY: Rich 4-Column Row Grid */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-5 xl:gap-6">
              {services.map((srv, idx) => (
                <Reveal key={srv.id} delay={Math.min(idx * 80, 400)}>
                  <ServiceCard srv={srv} onBookService={onBookService} />
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
