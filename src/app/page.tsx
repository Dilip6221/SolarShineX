"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Calendar } from "lucide-react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import SolarCalculator from "@/components/SolarCalculator";
import ServicesSection from "@/components/ServicesSection";
import GoogleReviewsSection from "@/components/GoogleReviewsSection";
import AboutSection from "@/components/AboutSection";
import ContactSection from "@/components/ContactSection";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import Footer from "@/components/Footer";
import { ScrollProgressBeam } from "@/components/Reveal";

export default function Home() {
  const router = useRouter();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    phone: string;
    name: string;
    role: string;
  } | null>(null);

  const [selectedCapacity, setSelectedCapacity] = useState(5);
  const [selectedService, setSelectedService] = useState("ONE_TIME_CLEANING");
  const [selectedPrice, setSelectedPrice] = useState(999);
  const [welcomeBanner, setWelcomeBanner] = useState(false);

  // Restore user session via dual persistence (LocalStorage + Server Cookie)
  useEffect(() => {
    // 1. Instant hydration from client storage so no flicker or false logout
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) {
          setCurrentUser(parsed);
        }
      }
    } catch (e) {}

    // 2. Verify with server API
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

  // Smooth scroll to target section when arriving via client-side navigation (e.g. from /contact to /#about)
  useEffect(() => {
    const handleScrollToHash = () => {
      if (typeof window !== "undefined" && window.location.hash) {
        const hash = window.location.hash.replace("#", "");
        if (hash) {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: "smooth" });
          } else {
            setTimeout(() => {
              document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
            }, 150);
          }
        }
      }
    };

    handleScrollToHash();
    window.addEventListener("hashchange", handleScrollToHash);
    return () => window.removeEventListener("hashchange", handleScrollToHash);
  }, []);

  // Detect 1-click WhatsApp Welcome Magic Login (?welcome=1)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("welcome") === "1") {
      setWelcomeBanner(true);
      if (params.get("book") === "1") {
        setBookingOpen(true);
      }
      const cleanHash = window.location.hash || "#services";
      window.history.replaceState(null, "", `${window.location.pathname}${cleanHash}`);
      const timer = setTimeout(() => setWelcomeBanner(false), 9000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleLoginSuccess = (user: { phone: string; name: string; role: string }) => {
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch (e) {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {}
  };

  const handleOpenBooking = () => {
    setSelectedCapacity(5);
    setSelectedService("ONE_TIME_CLEANING");
    setSelectedPrice(999);
    setBookingOpen(true);
  };

  const handleScrollToCalculator = () => {
    document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCalculatorSelect = (details: {
    capacityKw: number;
    plantType: string;
    estimatedLoss: number;
    recommendedPrice: number;
  }) => {
    setSelectedCapacity(details.capacityKw);
    setSelectedService("ONE_TIME_CLEANING");
    setSelectedPrice(details.recommendedPrice);
    setBookingOpen(true);
  };

  return (
    <main className="min-h-screen flex flex-col bg-[#08080A] text-zinc-100 relative">
      <ScrollProgressBeam />
      {/* Premium Header with Logo & all navigation options */}
      <Navbar
        onOpenBooking={handleOpenBooking}
        onOpenLogin={() => setLoginOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Hero Section */}
      <HeroSection
        onOpenBooking={handleOpenBooking}
        onScrollToCalculator={handleScrollToCalculator}
      />

      {/* Dynamic Loss & ROI Calculator */}
      <SolarCalculator onSelectPlanAndBook={handleCalculatorSelect} />

      {/* Dynamic Services Section */}
      <ServicesSection
        onBookService={(serviceName) => {
          setSelectedService(serviceName);
          setBookingOpen(true);
        }}
      />

      {/* Products Section (Temporarily Hidden) */}
      {/* <ProductsSection onInquire={handleOpenBooking} /> */}

      {/* Google & Verified Customer Reviews */}
      <GoogleReviewsSection />

      {/* About Us */}
      <AboutSection />

      {/* Contact Us */}
      <ContactSection currentUser={currentUser} />

      {/* Global Footer */}
      <Footer />

      {/* Phone-Only Booking Modal */}
      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        initialCapacity={selectedCapacity}
        initialService={selectedService}
        initialPrice={selectedPrice}
        currentUser={currentUser}
      />

      {/* Phone / Mobile OTP Login Drawer (Zero Email • Slides from Right) */}
      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* First-Time WhatsApp Magic Login Welcome Toast */}
      {welcomeBanner && (
        <div className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 max-w-md rounded-2xl bg-[#0B0B10]/95 backdrop-blur-xl border border-amber-400/40 shadow-[0_20px_55px_rgba(0,0,0,0.9)] p-4 flex items-start gap-3.5 animate-in slide-in-from-bottom-4 duration-300">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400/20 to-amber-500/5 border border-amber-400/30 flex items-center justify-center p-1.5 shrink-0">
            <img
              src="/solarshinexmain.png"
              alt="SolarShineX"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                SolarShineX Concierge
              </span>
            </div>
            <div className="text-xs font-black text-white">
              Welcome to SolarShineX{currentUser?.name ? `, ${currentUser.name}` : ""}
            </div>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Discover our professional cleaning and maintenance services. Explore our service packages and conveniently book a time slot that works best for you.
            </p>
            <button
              type="button"
              onClick={() => {
                setWelcomeBanner(false);
                handleOpenBooking();
              }}
              className="mt-1.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-[11px] font-black transition cursor-pointer shadow-sm"
            >
              <Calendar className="w-3 h-3" />
              <span>Book Cleaning Now</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setWelcomeBanner(false)}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Close welcome notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </main>
  );
}
