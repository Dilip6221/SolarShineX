"use client";

import { useState } from "react";
import { Calculator, ArrowRight, IndianRupee, Zap, Droplets, Calendar, Sparkles, TrendingUp } from "lucide-react";

interface SolarCalculatorProps {
  onSelectPlanAndBook: (details: {
    capacityKw: number;
    plantType: string;
    estimatedLoss: number;
    recommendedPrice: number;
  }) => void;
}

export default function SolarCalculator({ onSelectPlanAndBook }: SolarCalculatorProps) {
  const [capacity, setCapacity] = useState<number>(10);
  const [plantType, setPlantType] = useState<string>("residential");
  const [monthsUncleaned, setMonthsUncleaned] = useState<number>(2);

  const unitsPerKwDay = 4.2;
  const tariffPerUnit = 7.5;
  const monthlyGenerationPerKw = unitsPerKwDay * 30;

  const typeMultiplier = plantType === "industrial" ? 1.3 : plantType === "commercial" ? 1.15 : 1.0;
  const baseLossRate = monthsUncleaned === 1 ? 0.12 : monthsUncleaned === 2 ? 0.20 : 0.30;
  const lossPercentage = Math.min(Math.round(baseLossRate * typeMultiplier * 100), 38);

  const totalMonthlyUnits = capacity * monthlyGenerationPerKw;
  const monthlyLostUnits = Math.round(totalMonthlyUnits * (lossPercentage / 100));
  const monthlyFinancialLoss = Math.round(monthlyLostUnits * tariffPerUnit);

  const estimatedServicePrice = Math.max(
    699,
    capacity <= 10
      ? capacity * 99
      : capacity <= 50
      ? capacity * 79
      : capacity * 59
  );

  return (
    <section id="calculator" className="py-24 bg-[#0B0B0E]/70 border-y border-white/[0.05] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-gradient-to-r from-amber-500/15 to-amber-500/5 text-amber-300 border border-amber-500/30">
            <Calculator className="w-3.5 h-3.5 text-amber-400" />
            <span>Interactive Financial ROI Simulator</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            How Much Money Are You{" "}
            <span className="gold-gradient-text">
              Losing to Dirty Panels?
            </span>
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            Dust, pollen, and industrial emissions form an opaque film on solar glass.
            Simulate your monthly power generation drop and see your instant cleaning payback.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-7 glass-card p-6 sm:p-9 rounded-3xl border border-white/[0.08] bg-[#121216]/90 space-y-8 shadow-2xl">
            {/* Plant Capacity Slider & Presets */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-sm font-bold text-white tracking-wide">
                  Solar Plant Capacity (kW)
                </label>
                <span className="text-2xl font-black text-amber-400 px-4 py-1.5 rounded-xl bg-amber-400/10 border border-amber-400/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                  {capacity} kW
                </span>
              </div>

              {/* Slider */}
              <input
                type="range"
                min="3"
                max="100"
                step="1"
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full h-3 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />

              {/* Preset Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[3, 5, 10, 25, 50, 100].map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setCapacity(kw)}
                    className={`px-3.5 py-1.5 text-xs font-bold transition-all ${
                      capacity === kw
                        ? "btn-luxury-primary"
                        : "btn-luxury-secondary text-zinc-400"
                    }`}
                  >
                    {kw} kW
                  </button>
                ))}
              </div>
            </div>

            {/* Plant Structure Type */}
            <div className="space-y-3">
              <label className="text-sm font-bold text-white tracking-wide">
                Installation Type &amp; Environment
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "residential", label: "Residential Roof", desc: "Home / Bungalow" },
                  { id: "commercial", label: "Commercial / Office", desc: "RCC Terrace / Hospital" },
                  { id: "industrial", label: "Industrial Shed", desc: "Heavy Dust / Factory" },
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setPlantType(type.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      plantType === type.id
                        ? "bg-amber-400/10 border-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.15)] text-white"
                        : "bg-[#141419]/70 border-white/[0.06] text-zinc-400 hover:border-white/20"
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{type.label}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{type.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Months Uncleaned */}
            <div className="space-y-3">
              <label className="text-sm font-bold text-white tracking-wide">
                Time Since Last Professional Cleaning
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { val: 1, label: "1 Month Ago", note: "Moderate Dust" },
                  { val: 2, label: "2-3 Months Ago", note: "Heavy Soiling" },
                  { val: 3, label: "Over 4+ Months", note: "Baked Scale Stains" },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setMonthsUncleaned(item.val)}
                    className={`p-3.5 rounded-2xl border text-center transition-all ${
                      monthsUncleaned === item.val
                        ? "bg-amber-400/10 border-amber-400/60 shadow-[0_0_20px_rgba(245,158,11,0.15)] text-white"
                        : "bg-[#141419]/70 border-white/[0.06] text-zinc-400 hover:border-white/20"
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{item.label}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{item.note}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Summary Card */}
          <div className="lg:col-span-5 glass-card p-6 sm:p-9 rounded-3xl border border-amber-500/40 solar-glow bg-[#121216]/95 relative shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Estimated Financial Leak
                </span>
                <span className="text-xs px-3 py-1 rounded-full bg-red-500/15 text-red-400 font-black border border-red-500/30">
                  -{lossPercentage}% Power Drop
                </span>
              </div>

              {/* Loss Metric big display */}
              <div className="space-y-1">
                <div className="text-xs font-medium text-zinc-400">Estimated Monthly Loss:</div>
                <div className="text-4xl sm:text-5xl font-black text-red-400 flex items-center tracking-tight">
                  <IndianRupee className="w-8 h-8 sm:w-11 sm:h-11 text-red-400" />
                  <span>{monthlyFinancialLoss.toLocaleString("en-IN")}</span>
                  <span className="text-sm font-normal text-zinc-500 ml-2">/ month</span>
                </div>
                <p className="text-xs text-zinc-400 pt-1">
                  You are losing approx <strong className="text-white font-bold">{monthlyLostUnits} units (kWh)</strong> of clean electricity every 30 days.
                </p>
              </div>

              {/* Stats breakdown */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center text-xs p-3.5 rounded-2xl bg-[#141419]/90 border border-white/[0.06]">
                  <span className="text-zinc-300 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Monthly Power Lost
                  </span>
                  <span className="font-bold text-white">{monthlyLostUnits} kWh</span>
                </div>

                <div className="flex justify-between items-center text-xs p-3.5 rounded-2xl bg-[#141419]/90 border border-white/[0.06]">
                  <span className="text-zinc-300 flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-emerald-400" />
                    Recommended Cleaning Water
                  </span>
                  <span className="font-bold text-emerald-300">TDS &lt; 30 Demineralized</span>
                </div>

                <div className="flex justify-between items-center text-xs p-3.5 rounded-2xl bg-[#141419]/90 border border-white/[0.06]">
                  <span className="text-zinc-300 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    Recommended Frequency
                  </span>
                  <span className="font-bold text-emerald-400">
                    {plantType === "industrial" ? "Bi-Weekly (Every 15 Days)" : "Monthly AMC"}
                  </span>
                </div>
              </div>

              {/* Est Cleaning Cost & CTA */}
              <div className="pt-4 border-t border-white/10 space-y-4">
                <div className="flex justify-between items-baseline">
                  <div>
                    <div className="text-xs text-zinc-400">Single Deep Clean Cost:</div>
                    <div className="text-2xl font-black text-amber-400">
                      ₹{estimatedServicePrice.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-emerald-400 font-bold">
                      Payback: Instant (10 Days)
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Reclaims ₹{monthlyFinancialLoss} every month
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectPlanAndBook({
                      capacityKw: capacity,
                      plantType,
                      estimatedLoss: monthlyFinancialLoss,
                      recommendedPrice: estimatedServicePrice,
                    })
                  }
                  className="btn-luxury-primary w-full py-4 text-xs tracking-wider"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Book Cleaning For {capacity} kW Plant</span>
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
