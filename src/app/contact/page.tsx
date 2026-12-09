"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import ContactSection from "@/components/ContactSection";
import GoogleReviewsSection from "@/components/GoogleReviewsSection";
import Footer from "@/components/Footer";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import { ScrollProgressBeam } from "@/components/Reveal";

export default function ContactPage() {
  const router = useRouter();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    phone: string;
    name: string;
    role: string;
    email?: string | null;
    address?: string;
  } | null>(null);

  useEffect(() => {
    // 1. Instant client-side hydration
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) {
          setCurrentUser(parsed);
        }
      }
    } catch (e) {}

    // 2. Server revalidation
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
          } catch (e) {}
        } else {
          setCurrentUser(null);
          try {
            localStorage.removeItem("ssx_user_session");
            localStorage.removeItem("ssx_admin_last_activity");
            window.dispatchEvent(new Event("ssx-session-cleared"));
          } catch (e) {}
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
    <main className="min-h-screen flex flex-col bg-[#08080A] text-zinc-100 relative">
      <ScrollProgressBeam />
      <Navbar
        onOpenBooking={() => setBookingOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <div className="flex-1">
        <ContactSection currentUser={currentUser} isStandalonePage={true} />
        <GoogleReviewsSection />
      </div>

      <Footer />

      {/* Booking Modal */}
      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialService="ONE_TIME_CLEANING"
        initialPrice={999}
        initialCapacity={5}
      />

      {/* Login Drawer */}
      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(user) => setCurrentUser(user)}
      />
    </main>
  );
}
