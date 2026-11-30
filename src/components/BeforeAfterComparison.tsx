"use client";

import { useState } from "react";
import { Sparkles, AlertTriangle, CheckCircle, Flame, Zap, Droplet, ShieldCheck, Thermometer } from "lucide-react";

export default function BeforeAfterComparison() {
  const [activeTab, setActiveTab] = useState<"before" | "after">("after");

  return (
    <section id="comparison" className="py-24 relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-amber-500/5 blur-[120px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-gradient-to-r from-emerald-500/15 to-emerald-500/5 text-emerald-400 border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Proven Real-World Telemetry</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            See the{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400">
              Before vs After
            </span>{" "}
            Transformation
          </h2>
          <p className="text-slate-400 text-sm sm:text-base">
            It is not just about looks. Removing soiling restores photon transmission, cools down operating cell temperatures, and eliminates dangerous localized hotspots.
          </p>

          {/* Luxury Switcher Tab */}
          <div className="inline-flex p-1.5 rounded-2xl bg-[#101014]/90 border border-white/[0.08] shadow-xl">
            <button
              onClick={() => setActiveTab("before")}
              className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === "before"
                  ? "bg-red-500/20 text-red-300 border border-red-500/40 shadow-inner"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span>Before (Soiled &amp; Scaling)</span>
            </button>
            <button
              onClick={() => setActiveTab("after")}
              className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === "after"
                  ? "bg-gradient-to-r from-emerald-500/25 to-emerald-600/25 text-emerald-300 border border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>After SolarShineX Clean</span>
            </button>
          </div>
        </div>

        {/* Display Container */}
        <div className="max-w-4xl mx-auto">
          {activeTab === "before" ? (
            <div className="glass-card rounded-3xl p-6 sm:p-10 border border-red-500/30 bg-red-950/10 shadow-2xl transition-all">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                {/* Visual Representation */}
                <div className="space-y-4">
                  <div className="relative h-72 rounded-2xl bg-gradient-to-br from-stone-900 via-amber-950/30 to-stone-950 border border-stone-700/60 flex flex-col items-center justify-center p-6 text-center overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(#d97706_1px,transparent_1px)] [background-size:14px_14px] opacity-35 pointer-events-none" />

                    <span className="relative px-3.5 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-300 border border-red-500/40 mb-3">
                      Soiled &amp; Hard-Water Scale
                    </span>
                    <h4 className="relative text-xl font-black text-stone-200">
                      Opaque Dust Film &amp; Silica Stains
                    </h4>
                    <p className="relative text-xs text-stone-400 mt-2 max-w-xs leading-relaxed">
                      Photon reflection losses reach up to 31%. Hard water mineral salts bake into permanent silica etchings under 42°C sun.
                    </p>
                  </div>
                </div>

                {/* Metrics */}
                <div className="space-y-4">
                  <h3 className="text-xl font-black text-red-400 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                    Degraded Performance Audit
                  </h3>

                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-[#141419]/90 border border-white/[0.06] flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-300 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-red-400" />
                        Power Output
                      </span>
                      <span className="text-sm font-black text-red-400">14.1 kW (-28% loss)</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#141419]/90 border border-white/[0.06] flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-300 flex items-center gap-2">
                        <Flame className="w-4 h-4 text-amber-500" />
                        Cell Operating Temp
                      </span>
                      <span className="text-sm font-black text-amber-400">68°C (Dangerous Hotspots)</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#141419]/90 border border-white/[0.06] flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-300 flex items-center gap-2">
                        <Droplet className="w-4 h-4 text-zinc-500" />
                        Glass Transmittance
                      </span>
                      <span className="text-sm font-black text-zinc-400">71.4% (Impaired)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card rounded-3xl p-6 sm:p-10 border border-emerald-500/40 bg-emerald-950/10 shadow-[0_0_50px_rgba(16,185,129,0.15)] transition-all">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                {/* Visual Representation */}
                <div className="space-y-4">
                  <div className="relative h-72 rounded-2xl bg-gradient-to-br from-[#141419] via-[#0E0E12] to-emerald-950/30 border border-emerald-500/40 flex flex-col items-center justify-center p-6 text-center overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/10 via-transparent to-emerald-500/10 pointer-events-none" />

                    <span className="relative px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 mb-3 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      100% Optical Clarity Restored
                    </span>
                    <h4 className="relative text-xl font-black text-white">
                      Demineralized Pristine Surface
                    </h4>
                    <p className="relative text-xs text-zinc-300 mt-2 max-w-xs leading-relaxed">
                      Zero silica scale residue. 100% pure photon absorption across every silicon wafer cell without micro-scratches.
                    </p>
                  </div>
                </div>

                {/* Metrics */}
                <div className="space-y-4">
                  <h3 className="text-xl font-black text-emerald-400 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    Restored Peak Telemetry
                  </h3>

                  <div className="space-y-3">
                    <div className="p-4 rounded-xl bg-[#141419]/90 border border-emerald-500/20 flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-200 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400" />
                        Power Output
                      </span>
                      <span className="text-sm font-black text-emerald-400">19.8 kW (+40.4% surge)</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#141419]/90 border border-emerald-500/20 flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-200 flex items-center gap-2">
                        <Thermometer className="w-4 h-4 text-emerald-400" />
                        Cell Operating Temp
                      </span>
                      <span className="text-sm font-black text-emerald-300">41°C (Optimal &amp; Safe)</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#141419]/90 border border-emerald-500/20 flex justify-between items-center">
                      <span className="text-xs font-medium text-zinc-200 flex items-center gap-2">
                        <Droplet className="w-4 h-4 text-emerald-400" />
                        Glass Transmittance
                      </span>
                      <span className="text-sm font-black text-emerald-300">99.4% (Factory Peak)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
