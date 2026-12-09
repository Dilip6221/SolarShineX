"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";

interface LegalPageShellProps {
  badge: string;
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}

export default function LegalPageShell({
  badge,
  title,
  updatedAt,
  children,
}: LegalPageShellProps) {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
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
    <div className="min-h-screen bg-[#08080a] text-zinc-100 flex flex-col selection:bg-amber-400 selection:text-black">
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-4xl w-full mx-auto space-y-8">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/25 text-amber-400 text-[11px] font-bold uppercase tracking-widest ml-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{badge}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-zinc-500 font-mono">Last Updated: {updatedAt}</p>
        </div>

        <article className="glass-card rounded-3xl border border-white/[0.08] bg-[#0e0e12]/90 p-6 sm:p-10 space-y-6 text-sm text-zinc-300 leading-relaxed">
          {children}
        </article>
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
