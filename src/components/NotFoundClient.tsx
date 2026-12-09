"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Home,
  ArrowRight,
  Calendar,
  MessageCircle,
  Sparkles,
  Sun,
  Compass,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import { buildWhatsAppUrl } from "@/lib/siteConfig";

const QUICK_ROUTES = [
  { label: "Residential Cleaning", href: "/services/residential-cleaning" },
  { label: "Commercial Cleaning", href: "/services/commercial-cleaning" },
  { label: "Factory Cleaning", href: "/services/factory-cleaning" },
  { label: "Solar AMC", href: "/services/solar-amc" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact Us", href: "/contact" },
];

export default function NotFoundClient() {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [sunSpun, setSunSpun] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    id?: string | number;
    phone: string;
    name: string;
    role: string;
    address?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) setCurrentUser(parsed);
      }
    } catch {}
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col selection:bg-amber-400 selection:text-black overflow-x-clip">
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 relative flex items-center justify-center pt-28 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Atmospheric Golden-Hour Background Photo Layer */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572514/solarshinex/services/commercial-cleaning-cover.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-20 brightness-[0.55] contrast-125 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070709] via-[#070709]/70 to-[#070709]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#070709_72%)]" />
        </div>

        {/* Subtle Architectural Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(245,158,11,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.5) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(circle at center, black 25%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(circle at center, black 25%, transparent 75%)",
          }}
        />

        {/* Animated Solar Corona Eclipse Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[540px] sm:h-[540px] rounded-full bg-amber-500/[0.08] blur-[110px] animate-ssx-orb z-0"
        />

        <div className="relative z-10 max-w-4xl w-full mx-auto text-center space-y-8">
          {/* Live Telemetry Diagnostic Tag */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-black/70 backdrop-blur-xl border border-amber-400/25 text-amber-300 text-[11px] font-bold uppercase tracking-[0.2em] shadow-[0_0_25px_rgba(245,158,11,0.18)]">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>Error 404 • Route Out of Alignment</span>
          </div>

          {/* Monumental Solar Eclipse 404 Typography */}
          <div className="group/solar relative flex items-center justify-center py-2">
            {/* Orbital Hairline Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-56 h-56 sm:w-80 sm:h-80 rounded-full border border-amber-400/15 group-hover/solar:border-amber-400/45 group-hover/solar:scale-105 shadow-[0_0_80px_rgba(245,158,11,0.12)] group-hover/solar:shadow-[0_0_110px_rgba(245,158,11,0.28)] transition-all duration-700"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-72 h-72 sm:w-[24rem] sm:h-[24rem] rounded-full border border-dashed border-white/[0.08] group-hover/solar:border-amber-400/30 group-hover/solar:rotate-45 transition-all duration-1000 ease-out"
            />

            <div className="relative flex items-center justify-center gap-2 sm:gap-5 select-none">
              <span className="font-black text-[5.5rem] sm:text-[9rem] lg:text-[11rem] leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-300 to-zinc-700 drop-shadow-[0_12px_35px_rgba(0,0,0,0.9)] transition-transform duration-500 group-hover/solar:-translate-x-1">
                4
              </span>

              {/* Interactive Spinning Solar Core Ring replacing the "0" */}
              <button
                type="button"
                onClick={() => setSunSpun((prev) => !prev)}
                aria-label="Spin solar core"
                className="relative w-20 h-20 sm:w-32 sm:h-32 lg:w-36 lg:h-36 rounded-full flex items-center justify-center bg-[#08080a] border-2 border-amber-400/60 group-hover/solar:border-amber-300 shadow-[0_0_50px_rgba(245,158,11,0.45),inset_0_0_30px_rgba(245,158,11,0.2)] group-hover/solar:shadow-[0_0_80px_rgba(251,191,36,0.75),inset_0_0_40px_rgba(251,191,36,0.35)] animate-ssx-float cursor-pointer transition-all duration-500 focus:outline-none"
              >
                {/* Rotating Dashed Inner Corona Ring */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-2 rounded-full border border-dashed border-amber-300/35 group-hover/solar:border-amber-300/80 transition-transform duration-1000 ease-in-out ${
                    sunSpun ? "rotate-[360deg]" : "group-hover/solar:rotate-180"
                  }`}
                />
                {/* Spinning Sun Emblem */}
                <Sun
                  className={`w-9 h-9 sm:w-14 sm:h-14 text-amber-400 group-hover/solar:text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.85)] transition-transform duration-700 ease-out ${
                    sunSpun
                      ? "rotate-[360deg] scale-110"
                      : "group-hover/solar:rotate-[360deg] group-hover/solar:scale-110"
                  }`}
                />
              </button>

              <span className="font-black text-[5.5rem] sm:text-[9rem] lg:text-[11rem] leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-300 to-zinc-700 drop-shadow-[0_12px_35px_rgba(0,0,0,0.9)] transition-transform duration-500 group-hover/solar:translate-x-1">
                4
              </span>
            </div>
          </div>

          {/* Editorial Headline & Subcopy */}
          <div className="space-y-3 max-w-2xl mx-auto">
            <h1 className="font-cinzel text-2xl sm:text-4xl lg:text-5xl font-black tracking-wide text-white uppercase">
              Page Not In{" "}
              <span className="gold-gradient-text">Direct Sunlight</span>
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              The link you followed may have moved, expired, or never existed. Re-align with an active SolarShineX cleaning division or schedule your visit below.
            </p>
          </div>

          {/* Luxury Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href="/"
              className="ssx-sheen w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 shadow-[0_12px_32px_-8px_rgba(245,158,11,0.6)]"
            >
              <Home className="w-4 h-4" />
              <span>Return Home</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] backdrop-blur-xl border border-white/15 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Book Cleaning</span>
            </button>

            <a
              href={buildWhatsAppUrl("Hello SolarShineX! I need help finding a solar cleaning service.")}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Help</span>
            </a>
          </div>

          {/* Quick Destinations Panel */}
          <div className="pt-4">
            <div className="glass-card rounded-2xl border border-white/[0.08] bg-black/50 backdrop-blur-xl p-4 sm:p-5 max-w-2xl mx-auto space-y-3">
              <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
                <Compass className="w-3.5 h-3.5 text-amber-400" />
                <span>Popular Cleaning Destinations</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {QUICK_ROUTES.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-amber-400/15 border border-white/[0.08] hover:border-amber-400/40 text-xs font-semibold text-zinc-200 hover:text-amber-300 transition"
                  >
                    <Sparkles className="w-3 h-3 text-amber-400/80" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        currentUser={currentUser}
      />
      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(user));
          } catch {}
          setLoginOpen(false);
        }}
      />
    </div>
  );
}
