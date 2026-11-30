import { ShieldCheck, Award, Users, TrendingUp, CheckCircle, Sparkles } from "lucide-react";

export default function AboutSection() {
  const stats = [
    { label: "Solar Panels Restored", value: "50,000+", icon: Sparkles },
    { label: "Active Plant Capacity (AMC)", value: "15+ MW", icon: TrendingUp },
    { label: "Water TDS Maintained", value: "< 30 PPM", icon: ShieldCheck },
    { label: "Certified Safety Technicians", value: "35+", icon: Users },
  ];

  const safetyPoints = [
    "EN 361 Certified Full-Body Double Lanyard Safety Harnesses",
    "Zero Acid & Zero Caustic Chemical Guarantee (100% Eco-Pure)",
    "₹10 Crore Comprehensive Third-Party Public Liability Insurance",
    "Pre & Post Power Generation Analytics via Inverter SCADA",
    "FLIR Calibrated Thermal Drone Inspection Protocols",
  ];

  return (
    <section id="about" className="py-24 bg-[#0B0B0E]/70 border-y border-white/[0.05] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/10 text-amber-400 border border-amber-400/20">
              <Award className="w-3.5 h-3.5" />
              <span>About SolarShineX</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Protecting India&apos;s Clean Energy Investments With{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500">
                Precision Engineering
              </span>
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-normal">
              Solar panels are 25-year financial investments, but environmental soiling silently cuts their ROI by 20% to 35%. 
              Traditional unscientific methods — using borewell water with wipers or coarse detergents — cause permanent hard water scaling, scratch anti-reflective coatings, and void equipment warranties.
            </p>

            <p className="text-sm text-zinc-400 leading-relaxed">
              <strong>SolarShineX</strong> was built by renewable energy engineers to provide industrial-grade maintenance. 
              We bring containerized demineralized soft water (TDS &lt; 30), autonomous rotary crawlers, and aerial FLIR thermography directly to your rooftop or solar farm.
            </p>

            <div className="space-y-2.5 pt-2">
              {safetyPoints.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-xs text-zinc-200">
                  <div className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-3 h-3" />
                  </div>
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Stats & Highlights */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {stats.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <div
                    key={idx}
                    className="glass-card p-5 rounded-2xl border border-white/[0.08] bg-[#121216]/90 space-y-2 text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mx-auto text-amber-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white">{st.value}</div>
                    <div className="text-[11px] font-semibold text-zinc-400">{st.label}</div>
                  </div>
                );
              })}
            </div>

            {/* Quality Commitment Box */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-950/20 via-[#141419] to-[#0E0E12] border border-amber-500/25 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Zero-Scratch Guarantee</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                If our technician causes any micro-scratching or mechanical damage during service, 
                our liability insurance covers 100% panel replacement cost instantly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
