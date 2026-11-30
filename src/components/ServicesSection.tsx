"use client";

import { useEffect, useState } from "react";
import {
  Droplets,
  Flame,
  Activity,
  FileCheck,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Zap,
  Sun,
  Wrench,
  Cpu,
  ArrowRight,
  Loader2,
} from "lucide-react";

export interface DynamicService {
  id: number;
  slug: string;
  title: string;
  badge?: string;
  shortDesc?: string;
  description: string;
  icon: string;
  iconColor?: string;
  bgColor?: string;
  borderColor?: string;
  features: string[];
  price?: number | null;
  isActive: boolean;
  order: number;
}

interface ServicesSectionProps {
  onBookService?: (serviceName: string) => void;
}

// Icon resolver helper
export function resolveServiceIcon(iconName: string) {
  switch (iconName?.toLowerCase()) {
    case "flame":
    case "thermal":
    case "drone":
      return Flame;
    case "activity":
    case "telemetry":
    case "inverter":
      return Activity;
    case "shieldcheck":
    case "shield":
    case "amc":
      return ShieldCheck;
    case "filecheck":
    case "report":
    case "whatsapp":
      return FileCheck;
    case "zap":
    case "power":
      return Zap;
    case "sun":
    case "solar":
      return Sun;
    case "wrench":
    case "maintenance":
      return Wrench;
    case "cpu":
    case "tech":
      return Cpu;
    case "sparkles":
      return Sparkles;
    case "droplets":
    case "water":
    default:
      return Droplets;
  }
}

export default function ServicesSection({ onBookService }: ServicesSectionProps) {
  const [services, setServices] = useState<DynamicService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (data?.services) {
          setServices(data.services);
        }
      })
      .catch((err) => console.error("Error loading services:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="services" className="py-24 relative overflow-hidden bg-[#08080A]">
      {/* Background Ambient Glows */}
      <div className="absolute top-1/4 left-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-black/80 text-amber-300 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Industrial Grade Standards</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight uppercase leading-[1.1]">
            Scientific Maintenance,{" "}
            <span className="gold-gradient-text block font-serif tracking-normal mt-1">
              Not Just A Wiper &amp; Pipe
            </span>
          </h2>

          <p className="text-zinc-300 text-xs sm:text-base leading-relaxed max-w-2xl mx-auto font-normal">
            Using tap water, detergent, or abrasive brushes permanently voids your solar panel manufacturer warranty.
            Here is how SolarShineX engineers protect your multi-lakh asset with pure demineralization and aerial diagnostics.
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="p-7 rounded-3xl bg-[#111116]/80 border border-white/[0.08] animate-pulse space-y-4 h-80"
              >
                <div className="flex justify-between items-center">
                  <div className="w-12 h-12 rounded-2xl bg-white/10" />
                  <div className="w-24 h-6 rounded-full bg-white/10" />
                </div>
                <div className="w-3/4 h-6 rounded-lg bg-white/10" />
                <div className="w-full h-16 rounded-lg bg-white/5" />
                <div className="w-1/2 h-8 rounded-lg bg-white/10" />
              </div>
            ))}
          </div>
        )}

        {/* Dynamic Services Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {services.map((srv) => {
              const Icon = resolveServiceIcon(srv.icon);
              const iconColor = srv.iconColor || "text-amber-400";
              const bgColor = srv.bgColor || "bg-amber-500/10";
              const borderColor = srv.borderColor || "border-amber-500/25";

              return (
                <div
                  key={srv.id}
                  className="group relative p-7 rounded-3xl bg-gradient-to-b from-[#131318]/90 to-[#0C0C0F]/95 border border-white/[0.08] hover:border-amber-400/40 shadow-[0_12px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_20px_50px_rgba(245,158,11,0.12)] transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Top Row: Icon + Badge */}
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-12 h-12 rounded-2xl ${bgColor} border ${borderColor} flex items-center justify-center ${iconColor} shadow-md group-hover:scale-110 transition-transform duration-300`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>

                      {srv.badge && (
                        <span className="px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono font-bold tracking-wider uppercase bg-white/[0.05] border border-white/10 text-zinc-300 group-hover:border-amber-400/40 group-hover:text-amber-300 transition-colors">
                          {srv.badge}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-amber-300 transition-colors leading-snug">
                      {srv.title}
                    </h3>

                    {/* Description */}
                    <p className="text-xs sm:text-sm text-zinc-300 font-normal leading-relaxed">
                      {srv.description}
                    </p>

                    {/* Features List */}
                    {srv.features && srv.features.length > 0 && (
                      <ul className="pt-2 space-y-2 border-t border-white/[0.06]">
                        {srv.features.map((feat, fIdx) => (
                          <li
                            key={fIdx}
                            className="flex items-center gap-2 text-xs text-zinc-300 font-medium"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Card Bottom: Price + Action Button */}
                  <div className="pt-6 mt-4 border-t border-white/[0.06] flex items-center justify-between">
                    <div>
                      {srv.price ? (
                        <div>
                          <span className="text-[10px] text-zinc-400 uppercase font-mono block">Starting from</span>
                          <span className="text-base sm:text-lg font-black text-amber-400">
                            ₹{srv.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-zinc-400">Custom Plant Estimate</span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onBookService && onBookService(srv.title)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-200 bg-white/[0.06] hover:bg-amber-500 hover:text-black border border-white/10 hover:border-amber-400 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer touch-manipulation"
                    >
                      <span>Book Service</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}
