import { Cpu, Droplets, Wrench, Shield, Check, ArrowRight, Sparkles } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/siteConfig";

export default function ProductsSection({ onInquire }: { onInquire: (product: string) => void }) {
  const products = [
    {
      id: "crawler-robot",
      name: "SSX-Crawler Pro™",
      category: "Robotic Automation",
      badge: "Commercial & Farms",
      desc: "Industrial-grade lightweight solar crawler with dual rotary microfiber rollers, edge anti-fall sensors, and wireless joystick control. Cleans up to 1,200 panels per hour.",
      specs: ["Dual Microfiber Roller", "Wireless 150m Range", "Zero Scratch Guarantee", "Weight: 14.5 kg"],
      price: "₹1,85,000",
      icon: Cpu,
      iconColor: "text-amber-400",
      bgColor: "bg-amber-500/10",
      borderColor: "border-amber-500/20",
    },
    {
      id: "demineralizer-station",
      name: "AquaPure Mobile DI Station",
      category: "Water Treatment",
      badge: "Zero Scaling TDS < 30",
      desc: "Portable reverse osmosis and dual mixed-bed deionization resin system. Converts high TDS hard borewell water (800+ PPM) into pure soft water (< 30 PPM) on site.",
      specs: ["Capacity: 500 LPH", "Dual DI Resin Tanks", "Built-in TDS Monitor", "Trolley Mounted"],
      price: "₹48,000",
      icon: Droplets,
      iconColor: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/20",
    },
    {
      id: "carbon-pole",
      name: "CarbonPro Telescopic Jet Poles",
      category: "Manual Tooling",
      badge: "Rooftop Special",
      desc: "100% high-modulus Japanese carbon fiber poles reaching up to 45 feet. Featherlight rigidity with internal soft-water hose and 180° articulating brush head.",
      specs: ["Reach: Up to 45 Ft", "Weight: Only 2.8 kg", "Laser-cut Spray Nozzles", "Anti-Snag Hose"],
      price: "₹24,500",
      icon: Wrench,
      iconColor: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/20",
    },
    {
      id: "auto-sprinkler",
      name: "OptiMist Fixed Sprinkler Kit",
      category: "Automatic Fixed System",
      badge: "Remote Sites",
      desc: "Permanent brass atomizing mist nozzles installed along the top frame. Fully programmable solar controller runs automatically at sunrise for 90 seconds.",
      specs: ["360° Mist Coverage", "Water Saving: 70%", "Solar Powered Timer", "Self-Cleaning Valves"],
      price: "₹14,999 / 10kW",
      icon: Shield,
      iconColor: "text-purple-400",
      bgColor: "bg-purple-500/10",
      borderColor: "border-purple-500/20",
    },
  ];

  return (
    <section id="products" className="py-24 bg-[#0B0B0E]/70 border-y border-white/[0.05] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/10 text-amber-400 border border-amber-400/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Industrial Hardware &amp; Tooling</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            Specialized Solar Equipment{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-500">
              For Plants &amp; Contractors
            </span>
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            We don&apos;t just clean — we design, manufacture, and supply certified robotic crawlers, mobile demineralizers, and telescopic poles across India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((prod) => {
            const Icon = prod.icon;
            return (
              <div
                key={prod.id}
                className="glass-card rounded-2xl p-6 border border-white/[0.08] bg-[#121216]/90 flex flex-col justify-between hover:border-amber-500/30 transition group"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center ${prod.bgColor} ${prod.borderColor} border`}
                    >
                      <Icon className={`w-5 h-5 ${prod.iconColor}`} />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/5 text-zinc-300 border border-white/10">
                      {prod.badge}
                    </span>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-amber-400">{prod.category}</div>
                    <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors mt-0.5">
                      {prod.name}
                    </h3>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed">{prod.desc}</p>

                  <div className="pt-2 space-y-1.5 border-t border-white/[0.06]">
                    {prod.specs.map((sp, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{sp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/[0.06] space-y-3">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-zinc-400">Starting from:</span>
                    <span className="text-lg font-black text-white">{prod.price}</span>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      `Hello SolarShineX, I am interested in purchasing the ${prod.name}`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-luxury-secondary w-full py-3 text-xs tracking-wider"
                  >
                    <span>Inquire via WhatsApp</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
