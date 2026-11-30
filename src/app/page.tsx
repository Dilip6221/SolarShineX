"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import SolarCalculator from "@/components/SolarCalculator";
import ServicesSection from "@/components/ServicesSection";
import ProductsSection from "@/components/ProductsSection";
import BeforeAfterComparison from "@/components/BeforeAfterComparison";
import AmcPlans from "@/components/AmcPlans";
import AboutSection from "@/components/AboutSection";
import ContactSection from "@/components/ContactSection";
import BookingModal from "@/components/BookingModal";
import LoginDrawer from "@/components/LoginDrawer";
import Footer from "@/components/Footer";

export default function Home() {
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

  const handlePlanSelect = (planName: string, price: number) => {
    const serviceTypeKey =
      planName.toLowerCase().includes("basic")
        ? "AMC_QUARTERLY"
        : planName.toLowerCase().includes("pro")
        ? "AMC_MONTHLY"
        : "ONE_TIME_CLEANING";

    setSelectedService(serviceTypeKey);
    setSelectedPrice(price);
    setBookingOpen(true);
  };

  return (
    <main className="min-h-screen flex flex-col bg-[#08080A] text-zinc-100">
      {/* Premium Header with Logo & all 7 navigation options */}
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

      {/* Products Section */}
      <ProductsSection onInquire={handleOpenBooking} />

      {/* Before / After Technical Comparison */}
      <BeforeAfterComparison />

      {/* AMC Maintenance Plans */}
      <AmcPlans onSelectPlan={handlePlanSelect} />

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
      />

      {/* Phone / Mobile OTP Login Drawer (Zero Email • Slides from Right) */}
      <LoginDrawer
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </main>
  );
}
