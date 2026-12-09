import Link from "next/link";
import { ShieldCheck, Award, Users, TrendingUp, Sparkles, ArrowRight } from "lucide-react";

export default function AboutSection() {
  const highlights = [
    { label: "Panels Restored", value: "50,000+", icon: Sparkles },
    { label: "Active Plant AMC", value: "15+ MW", icon: TrendingUp },
    { label: "Pure Water TDS", value: "< 30 PPM", icon: ShieldCheck },
    { label: "Certified Crew", value: "35+", icon: Users },
  ];

  return (
    <section
      id="about"
      className="py-16 sm:py-20 scroll-mt-20 bg-[#0B0B0E]/70 border-y border-white/[0.05] relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#121218]/95 via-[#0D0D12] to-[#0A0A0E] p-7 sm:p-10 lg:p-12 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Compact Intro Copy */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/10 text-amber-400 border border-amber-400/20">
              <Award className="w-3.5 h-3.5" />
              <span>About SolarShineX</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
              Protecting Clean Energy Investments With{" "}
              <span className="gold-gradient-text">Precision Engineering</span>
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
              Built by solar care specialists, <strong>SolarShineX</strong> replaces harsh borewell water and scratch-prone wipers with containerized demineralized water (&lt; 30 PPM TDS) and non-abrasive soft-bristle precision across residential, commercial, hospital &amp; factory rooftops.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link
                href="/about"
                className="btn-luxury-primary px-6 py-3 text-xs tracking-wider"
              >
                <span>Read Our Full Story</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
              </Link>
              <span className="text-xs text-zinc-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>100% Zero-Scratch Liability Guarantee</span>
              </span>
            </div>
          </div>

          {/* Compact 2x2 Key Metrics */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            {highlights.map((st, idx) => {
              const Icon = st.icon;
              return (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:border-amber-400/35 transition text-center space-y-1.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mx-auto text-amber-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-white">{st.value}</div>
                  <div className="text-[11px] font-medium text-zinc-400">{st.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
