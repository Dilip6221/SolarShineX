"use client";

import { Check, Sparkles, ArrowRight, Shield } from "lucide-react";

interface AmcPlansProps {
  onSelectPlan: (planName: string, price: number) => void;
}

export default function AmcPlans({ onSelectPlan }: AmcPlansProps) {
  const plans = [
    {
      name: "Residential Basic",
      tagline: "For 3 kW - 8 kW Rooftops",
      price: 3499,
      billing: "per year (4 Quarterly Visits)",
      popular: false,
      features: [
        "4 Professional Cleanings per year",
        "Demineralized Soft Water (TDS < 30 PPM)",
        "Zero-scratch microfiber brush wash",
        "Inverter error code diagnostics",
        "Digital WhatsApp report after every visit",
      ],
      ctaText: "Select Basic AMC",
    },
    {
      name: "Residential Pro Max",
      tagline: "For 5 kW - 15 kW Rooftops",
      price: 7999,
      billing: "per year (12 Monthly Visits)",
      popular: true,
      features: [
        "12 Monthly Cleanings (Year-Round Peak)",
        "100% Demineralized pure soft water wash",
        "2x Annual Thermal Hotspot Diagnostics",
        "Inverter & Earthing resistance check",
        "Priority emergency bird droppings cleanup",
        "Before/After Power Generation Log",
      ],
      ctaText: "Get Pro Max (Recommended)",
    },
    {
      name: "Commercial & Industrial",
      tagline: "For 25 kW - 500+ kW Plants",
      price: 19999,
      billing: "custom starting per plant",
      popular: false,
      features: [
        "Bi-weekly / Monthly robotic crawler rounds",
        "Per-string performance & visual hotspot inspection",
        "I-V string curve tracing & diode audits",
        "Certified EN-compliant safety harness crews",
        "Dedicated Enterprise Account Manager",
        "GST Invoicing & Generation Warranty",
      ],
      ctaText: "Request Enterprise Quote",
    },
  ];

  return (
    <section id="pricing" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-gradient-to-r from-amber-500/15 to-amber-500/5 text-amber-300 border border-amber-500/30">
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Annual Maintenance Contracts (AMC)</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Worry-Free Year-Round{" "}
            <span className="gold-gradient-text">
              Solar Peak Output
            </span>
          </h2>
          <p className="text-slate-400 text-sm sm:text-base">
            No need to remember booking every month. Our automated dispatch team arrives on schedule to clean, test, and protect your solar panels.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {plans.map((p, idx) => (
            <div
              key={idx}
              className={`glass-card rounded-3xl p-8 flex flex-col justify-between transition-all relative ${
                p.popular
                  ? "border-2 border-amber-400/80 bg-gradient-to-b from-amber-950/20 via-[#121217] to-[#0A0A0D] shadow-[0_0_40px_rgba(245,158,11,0.25)] scale-105 z-10"
                  : "border border-white/[0.08] bg-[#121216]/90"
              }`}
            >
              {p.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black text-[11px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Most Popular
                </div>
              )}

              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-black text-white">{p.name}</h3>
                  <p className="text-xs text-zinc-400 mt-1">{p.tagline}</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-black text-white">
                      ₹{p.price.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400 font-medium">{p.billing}</div>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/10">
                  {p.features.map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-start gap-2.5 text-xs text-zinc-300">
                      <div className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8">
                <button
                  type="button"
                  onClick={() => onSelectPlan(p.name, p.price)}
                  className={`w-full py-4 text-xs tracking-wider ${
                    p.popular ? "btn-luxury-primary" : "btn-luxury-secondary"
                  }`}
                >
                  <span>{p.ctaText}</span>
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
