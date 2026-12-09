"use client";

import { useState, useEffect, useRef } from "react";
import {
  Eye,
  Flame,
  Droplets,
  Calendar,
  Zap,
  Thermometer,
  Sparkles,
  Leaf,
  IndianRupee,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { Reveal } from "@/components/Reveal";

type InspectionLens = "OPTICAL" | "THERMAL" | "PURE_WASH";

interface SolarCommandVaultProps {
  onBookWithCapacity: (capacityKw: number) => void;
}

const PRESET_CAPACITIES = [
  { label: "5 kW", sub: "Home", value: 5 },
  { label: "15 kW", sub: "Villa", value: 15 },
  { label: "50 kW", sub: "Commercial", value: 50 },
  { label: "100 kW", sub: "Industrial", value: 100 },
];

// Deterministic hotspot heat weights across the 18 cells (indices 0..17)
const CELL_HEAT_MAP = [
  0.22, 0.45, 0.92, 0.58, 0.25, 0.18,
  0.34, 0.88, 1.0, 0.74, 0.42, 0.30,
  0.19, 0.52, 0.78, 0.49, 0.94, 0.62,
];

export default function SolarCommandVault({
  onBookWithCapacity,
}: SolarCommandVaultProps) {
  const [lens, setLens] = useState<InspectionLens>("THERMAL");
  const [capacityKw, setCapacityKw] = useState<number>(15);
  const [soilingMonths, setSoilingMonths] = useState<number>(5);
  const [inspectedCell, setInspectedCell] = useState<number>(8);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 22, ry: -4 });

  // Realistic Gujarat irradiance + dust/soiling loss model
  const lossFraction = Math.min(0.32, 0.06 + soilingMonths * 0.022);
  const annualKwhBaseline = capacityKw * 4.2 * 365;
  const recoveredKwhYear = Math.round(annualKwhBaseline * lossFraction);
  const recoveredDailyKwh = (recoveredKwhYear / 365).toFixed(1);
  const recoveredRupeesYear = Math.round(recoveredKwhYear * 7.5);
  const co2RestoredKg = Math.round(recoveredKwhYear * 0.82);

  // Smooth tween animation whenever annual rupee yield changes
  const [displayRupees, setDisplayRupees] = useState<number>(recoveredRupeesYear);
  const prevRupeesRef = useRef<number>(recoveredRupeesYear);

  useEffect(() => {
    const startVal = prevRupeesRef.current;
    const endVal = recoveredRupeesYear;
    if (startVal === endVal) return;

    const startTime = performance.now();
    const duration = 360;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayRupees(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRupeesRef.current = endVal;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      prevRupeesRef.current = endVal;
    };
  }, [recoveredRupeesYear]);

  // Selected cell live telemetry synced to lens & soiling severity
  const cellWeight = CELL_HEAT_MAP[inspectedCell] ?? 0.6;
  const hotspotTemp = (44 + cellWeight * soilingMonths * 3.1).toFixed(1);
  const cleanTemp = (40.5 + cellWeight * 1.4).toFixed(1);
  const activeCellTemp = lens === "PURE_WASH" ? cleanTemp : hotspotTemp;
  const activePhotonEfficiency =
    lens === "PURE_WASH"
      ? "99.4"
      : (100 - lossFraction * 100 * (0.75 + cellWeight * 0.45)).toFixed(1);

  return (
    <section className="relative py-20 sm:py-24 bg-[#08080C] border-b border-white/[0.06] overflow-x-clip">
      {/* Subtle Architectural Blueprint Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(245,158,11,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.5) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      {/* Ambient Backlight Aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/4 left-1/4 w-[460px] h-[360px] rounded-full blur-[140px] transition-colors duration-700 animate-ssx-orb ${
          lens === "THERMAL"
            ? "bg-orange-600/15"
            : lens === "PURE_WASH"
            ? "bg-emerald-500/12"
            : "bg-amber-500/12"
        }`}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Top Heading */}
        <Reveal variant="up">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-white/[0.05] text-amber-300 border border-amber-400/25 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>3D Diagnostic &amp; Yield Recovery Vault</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-editorial font-bold text-white tracking-tight leading-[1.08]">
              Your Roof’s Hidden{" "}
              <span className="italic gold-gradient-text font-sans font-black">
                Power Recovery
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Switch diagnostic lenses, tap any solar cell, and tune your plant kW below to inspect real-time thermal hotspots and annual revenue recovery.
            </p>
          </div>

          {/* 3-Lens Segmented Diagnostic Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#111119] border border-white/[0.09] shadow-2xl self-start lg:self-auto w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setLens("OPTICAL")}
              className={`px-3 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                lens === "OPTICAL"
                  ? "bg-amber-400 text-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Dust Audit</span>
            </button>

            <button
              type="button"
              onClick={() => setLens("THERMAL")}
              className={`px-3 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                lens === "THERMAL"
                  ? "bg-gradient-to-r from-orange-500 to-amber-400 text-zinc-950 shadow-[0_0_22px_rgba(249,115,22,0.4)]"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>Heat-Soil View</span>
            </button>

            <button
              type="button"
              onClick={() => setLens("PURE_WASH")}
              className={`px-3 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                lens === "PURE_WASH"
                  ? "bg-gradient-to-r from-emerald-400 to-teal-300 text-zinc-950 shadow-[0_0_22px_rgba(16,185,129,0.4)]"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Droplets className="w-3.5 h-3.5 shrink-0" />
              <span>RO+DI Wash</span>
            </button>
          </div>
        </div>
        </Reveal>

        {/* Main Vault Console: Left 3D Isometric Array (7 cols) | Right Yield Configurator (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT STAGE: 3D Isometric Interactive Solar Array Viewport */}
          <Reveal
            variant="left"
            delay={80}
            className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#12121A] via-[#0D0D13] to-[#08080C] border border-white/[0.09] p-4 sm:p-6 flex flex-col justify-between gap-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] overflow-hidden relative"
          >
            {/* Top Diagnostic HUD Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 border border-white/10 font-mono font-bold text-zinc-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    lens === "PURE_WASH"
                      ? "bg-emerald-400"
                      : lens === "THERMAL"
                      ? "bg-orange-500 animate-ping"
                      : "bg-amber-400 animate-pulse"
                  }`}
                />
                <span>
                  {lens === "THERMAL"
                    ? "HEAT-SOIL AUDIT • 18 CELLS"
                    : lens === "PURE_WASH"
                    ? "AQUAPURE DM • 18 PPM"
                    : `SOILING SCAN • ${soilingMonths} MO`}
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-full bg-black/70 border border-white/10 font-mono font-bold text-amber-300">
                CELL #{String(inspectedCell + 1).padStart(2, "0")} • {activeCellTemp}°C
              </div>
            </div>

            {/* 3D Isometric Array Canvas */}
            <div
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = (e.clientX - rect.left) / rect.width - 0.5;
                const ny = (e.clientY - rect.top) / rect.height - 0.5;
                setTilt({ rx: 22 - ny * 8, ry: -4 + nx * 10 });
              }}
              onMouseLeave={() => setTilt({ rx: 22, ry: -4 })}
              className="relative py-4 sm:py-7 flex items-center justify-center animate-ssx-float"
            >
              <div
                style={{
                  transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry * 0.4}deg) rotateZ(-4deg)`,
                }}
                className="relative w-full max-w-[540px] rounded-2xl p-2.5 sm:p-3.5 bg-gradient-to-br from-zinc-700/70 via-zinc-900 to-zinc-800/80 border border-white/20 shadow-[0_30px_50px_rgba(0,0,0,0.85)] transition-transform duration-300 ease-out"
              >
                {/* Inner Monocrystalline Grid (6x3 Desktop, 6x3 Crisp Mobile) */}
                <div className="relative grid grid-cols-6 gap-1.5 sm:gap-2 p-2 rounded-xl bg-[#060913] overflow-hidden border border-white/10">
                  {CELL_HEAT_MAP.map((heat, idx) => {
                    const isHotspot = heat > 0.72;
                    const isFocused = idx === inspectedCell;
                    const dustOpacity = Math.min(
                      0.72,
                      0.14 + heat * soilingMonths * 0.055
                    );

                    // Dynamic cell styling per lens mode
                    let cellBg =
                      "linear-gradient(145deg, #0b1633 0%, #071024 60%, #0d1b3d 100%)";
                    if (lens === "THERMAL") {
                      if (heat > 0.85) {
                        cellBg =
                          "linear-gradient(135deg, #fde047 0%, #f97316 55%, #dc2626 100%)";
                      } else if (heat > 0.55) {
                        cellBg =
                          "linear-gradient(135deg, #ea580c 0%, #9333ea 65%, #3b0764 100%)";
                      } else {
                        cellBg =
                          "linear-gradient(135deg, #4c1d95 0%, #1e1b4b 70%, #0f172a 100%)";
                      }
                    } else if (lens === "PURE_WASH") {
                      cellBg =
                        "linear-gradient(145deg, #0c234d 0%, #081838 55%, #0f2f5f 100%)";
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setInspectedCell(idx)}
                        onMouseEnter={() => setInspectedCell(idx)}
                        aria-label={`Inspect solar cell ${idx + 1}`}
                        style={{ background: cellBg }}
                        className={`relative aspect-[4/3] rounded-md border transition-all duration-300 cursor-pointer overflow-hidden ${
                          isFocused
                            ? "border-amber-300 ring-2 ring-amber-400/75 scale-[1.06] z-20"
                            : "border-white/[0.12] hover:border-white/40"
                        } ${
                          lens === "THERMAL" && isHotspot
                            ? "animate-ssx-hotspot"
                            : ""
                        }`}
                      >
                        {/* Busbar Silver Lines */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-x-0 top-1/3 h-px bg-white/[0.14]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-x-0 top-2/3 h-px bg-white/[0.14]"
                        />

                        {/* Optical Dust / Mineral Chalk Overlay */}
                        {lens === "OPTICAL" && (
                          <div
                            style={{ opacity: dustOpacity }}
                            className="absolute inset-0 bg-gradient-to-tr from-amber-900/75 via-stone-400/45 to-transparent"
                          />
                        )}

                        {/* Pure Wash Specular Reflection */}
                        {lens === "PURE_WASH" && (
                          <div className="absolute inset-0 bg-gradient-to-br from-emerald-300/20 via-transparent to-cyan-400/15" />
                        )}

                        {/* Hotspot Reticle Indicator */}
                        {lens === "THERMAL" && isHotspot && (
                          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_#fff]" />
                        )}
                      </button>
                    );
                  })}

                  {/* Animated Laser / RO+DI Water Curtain Sweep */}
                  {lens === "PURE_WASH" ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-emerald-300/45 to-cyan-300/15 blur-[2px] animate-ssx-sweep"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 h-8 bg-gradient-to-b from-transparent ${
                        lens === "THERMAL"
                          ? "via-orange-400/20"
                          : "via-amber-300/15"
                      } to-transparent animate-ssx-radar`}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Bottom 3-Metric Telemetry Readout Strip */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2 border-t border-white/[0.07]">
              <div className="rounded-2xl bg-black/50 border border-white/[0.06] p-2.5 sm:p-3">
                <div className="flex items-center gap-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-zinc-400">
                  <Thermometer className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="sm:hidden">Temp</span>
                  <span className="hidden sm:inline">Cell Temp</span>
                </div>
                <div
                  className={`font-mono text-sm sm:text-lg font-black mt-1 ${
                    lens === "PURE_WASH"
                      ? "text-emerald-400"
                      : lens === "THERMAL"
                      ? "text-orange-400"
                      : "text-amber-300"
                  }`}
                >
                  {activeCellTemp}°C
                </div>
              </div>

              <div className="rounded-2xl bg-black/50 border border-white/[0.06] p-2.5 sm:p-3">
                <div className="flex items-center gap-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-zinc-400">
                  <Gauge className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="sm:hidden">Capture</span>
                  <span className="hidden sm:inline">Absorption</span>
                </div>
                <div
                  className={`font-mono text-sm sm:text-lg font-black mt-1 ${
                    lens === "PURE_WASH" ? "text-emerald-400" : "text-white"
                  }`}
                >
                  {activePhotonEfficiency}%
                </div>
              </div>

              <div className="rounded-2xl bg-black/50 border border-white/[0.06] p-2.5 sm:p-3">
                <div className="flex items-center gap-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-zinc-400">
                  {lens === "PURE_WASH" ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3 h-3 text-orange-400 shrink-0" />
                  )}
                  <span className="sm:hidden">Status</span>
                  <span className="hidden sm:inline">Diagnosis</span>
                </div>
                <div
                  className={`text-xs sm:text-sm font-black mt-1 ${
                    lens === "PURE_WASH" ? "text-emerald-400" : "text-orange-300"
                  }`}
                >
                  <span className="sm:hidden">
                    {lens === "PURE_WASH"
                      ? "Optimal"
                      : cellWeight > 0.7
                      ? "Hotspot"
                      : "Dusting"}
                  </span>
                  <span className="hidden sm:inline">
                    {lens === "PURE_WASH"
                      ? "Zero Hotspot"
                      : cellWeight > 0.7
                      ? "Hotspot Risk"
                      : "Dust Shading"}
                  </span>
                </div>
              </div>
            </div>
          </Reveal>

          {/* RIGHT CONSOLE: Live Plant Yield & Rupee Recovery Configurator */}
          <Reveal
            variant="right"
            delay={140}
            className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#14141D] via-[#0F0F15] to-[#0A0A0E] border border-amber-400/20 p-5 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ssx-sheen"
          >
            <div className="space-y-5">
              {/* Preset Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[11px]">
                    1. Select Plant Capacity
                  </span>
                  <span className="font-mono font-black text-amber-400 text-sm">
                    {capacityKw} kW
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {PRESET_CAPACITIES.map((p) => {
                    const active = capacityKw === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setCapacityKw(p.value)}
                        className={`py-2 px-1 rounded-xl border text-center transition cursor-pointer ${
                          active
                            ? "bg-amber-400 text-zinc-950 border-amber-200 shadow-[0_0_18px_rgba(245,158,11,0.35)]"
                            : "bg-white/[0.03] text-zinc-300 border-white/[0.08] hover:border-white/25"
                        }`}
                      >
                        <div className="font-mono text-xs font-black">
                          {p.label}
                        </div>
                        <div
                          className={`text-[9px] font-semibold ${
                            active ? "text-zinc-900" : "text-zinc-500"
                          }`}
                        >
                          {p.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="range"
                  min={3}
                  max={250}
                  step={1}
                  value={capacityKw}
                  onChange={(e) => setCapacityKw(Number(e.target.value))}
                  aria-label="Solar plant capacity in kW"
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Uncleaned Months Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[11px]">
                    2. Months Without Pure Wash
                  </span>
                  <span className="font-mono font-black text-orange-400 text-sm">
                    {soilingMonths} {soilingMonths === 1 ? "Month" : "Months"} (-
                    {Math.round(lossFraction * 100)}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={soilingMonths}
                  onChange={(e) => setSoilingMonths(Number(e.target.value))}
                  aria-label="Months without solar cleaning"
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Hero Live Recovery Output Box */}
              <div className="rounded-2xl bg-gradient-to-br from-amber-500/[0.12] via-black/60 to-emerald-500/[0.08] border border-amber-400/35 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Estimated Yield Recovered
                  </span>
                  <span className="font-mono text-emerald-400">
                    +{Math.round(lossFraction * 100)}% Boost
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <IndianRupee className="w-6 h-6 text-amber-400 self-center" />
                  <span className="font-mono text-3xl sm:text-4xl font-black gold-gradient-text tabular-nums">
                    {displayRupees.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs font-bold text-zinc-400">/ year</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.08] text-xs">
                  <div className="flex items-center gap-2 text-zinc-200 font-semibold">
                    <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="tabular-nums">+{recoveredDailyKwh} kWh/day</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-200 font-semibold">
                    <Leaf className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="tabular-nums">
                      {co2RestoredKg.toLocaleString("en-IN")} kg CO₂
                    </span>
                  </div>
                </div>

                <div className="text-[10px] text-zinc-500">
                  Est. on 4.2 kWh/kW/day Gujarat solar yield &amp; ₹7.5/unit tariff
                </div>
              </div>
            </div>

            {/* Direct Action Button Passing Configured Capacity into BookingModal */}
            <button
              type="button"
              onClick={() => onBookWithCapacity(capacityKw)}
              className="btn-luxury-primary w-full py-3.5 px-5 text-xs tracking-wider"
            >
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Book {capacityKw} kW Precision Wash</span>
              <ArrowUpRight className="w-4 h-4 text-amber-400" />
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
