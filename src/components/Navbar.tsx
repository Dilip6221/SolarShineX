"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Calendar,
  User,
  LogOut,
  Menu,
  X,
  Droplets,
  Cpu,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Newspaper,
  Info,
  Phone,
  Star,
  Images,
  ShieldAlert,
} from "lucide-react";
import { resolveServiceIcon, DynamicService } from "@/components/ServicesSection";

interface NavbarProps {
  onOpenBooking: () => void;
  onOpenLogin: () => void;
  currentUser: { id?: string | number; phone: string; name: string; role: string } | null;
  onLogout: () => void;
}

export default function Navbar({
  onOpenBooking,
  onOpenLogin,
  currentUser,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [servicesDropdown, setServicesDropdown] = useState(false);
  const [productsDropdown, setProductsDropdown] = useState(false);
  const [accountDropdown, setAccountDropdown] = useState(false);
  const [dynamicServices, setDynamicServices] = useState<DynamicService[]>([]);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [effectiveUser, setEffectiveUser] = useState(currentUser);

  const accountMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  // Sync effectiveUser with currentUser, localStorage, and live session clearance
  useEffect(() => {
    if (currentUser) {
      setEffectiveUser(currentUser);
      return;
    }

    const syncFromStorage = () => {
      try {
        const stored = localStorage.getItem("ssx_user_session");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.phone) {
            setEffectiveUser(parsed);
            return parsed;
          }
        }
      } catch {}
      setEffectiveUser(null);
      return null;
    };

    const parsed = syncFromStorage();

    // Ensure expired ADMIN/TECHNICIAN localStorage state never stays visible on public pages
    if (parsed && (parsed.role === "ADMIN" || parsed.role === "TECHNICIAN")) {
      fetch("/api/auth/me", { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          if (data?.authenticated && data?.user) {
            setEffectiveUser(data.user);
          } else {
            setEffectiveUser(null);
            try {
              localStorage.removeItem("ssx_user_session");
              localStorage.removeItem("ssx_admin_last_activity");
            } catch {}
          }
        })
        .catch(() => {});
    }

    const onCleared = () => setEffectiveUser(null);
    window.addEventListener("ssx-session-cleared", onCleared);
    return () => window.removeEventListener("ssx-session-cleared", onCleared);
  }, [currentUser]);

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (data?.services && Array.isArray(data.services)) {
          setDynamicServices(data.services);
        }
      })
      .catch(() => {})
      .finally(() => setServicesLoaded(true));
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountDropdown(false);
    setServicesDropdown(false);
    setProductsDropdown(false);
  }, [pathname]);

  // Close account dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountDropdown(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountDropdown(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Lock background scroll when mobile drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  // Smooth client-side SPA navigation without hard page reload
  const handleNavClick = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    setServicesDropdown(false);
    setProductsDropdown(false);
    setMobileMenuOpen(false);

    if (pathname === "/") {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        window.history.pushState(null, "", `#${sectionId}`);
      }
    } else {
      router.push(`/#${sectionId}`);
    }
  };

  const isStaff = effectiveUser?.role === "ADMIN" || effectiveUser?.role === "TECHNICIAN";

  return (
    <>
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#08080A]/92 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.7)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center shrink-0 group">
            <Image
              src="/solarshinexmain.png"
              alt="SolarShineX - Solar Cleaning & Maintenance"
              width={240}
              height={70}
              className="h-10 sm:h-12 lg:h-[52px] w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] drop-shadow-[0_4px_20px_rgba(245,158,11,0.22)]"
              priority
            />
          </Link>

          {/* Desktop Center Navigation (Clean Single-Line Airy Spacing) */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-[15px] xl:text-base font-bold tracking-wide text-zinc-200 whitespace-nowrap">
            {/* Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setServicesDropdown(true)}
              onMouseLeave={() => setServicesDropdown(false)}
            >
              <button
                type="button"
                className="flex items-center gap-1 hover:text-amber-400 py-2 transition-colors cursor-pointer"
              >
                <span>Services</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${
                    servicesDropdown ? "rotate-180 text-amber-400" : ""
                  }`}
                />
              </button>

              {servicesDropdown && (
                <div className="absolute top-full left-0 w-64 bg-[#121216]/98 backdrop-blur-2xl p-2.5 rounded-2xl border border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.85)] space-y-1 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[460px] overflow-y-auto">
                  <Link
                    href="/#services"
                    onClick={(e) => {
                      setServicesDropdown(false);
                      handleNavClick(e, "services");
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-400/12 border border-amber-400/25 text-xs font-black text-amber-300 hover:bg-amber-400/20 transition mb-1"
                  >
                    <span>All Services</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {dynamicServices.length > 0 ? (
                    dynamicServices.map((service) => {
                      const IconComponent = resolveServiceIcon(service.icon);
                      const iconColor = service.iconColor || "text-amber-400";
                      const bgColor = service.bgColor || "bg-amber-500/10";
                      const borderColor = service.borderColor || "border-amber-500/20";

                      return (
                        <Link
                          key={service.id}
                          href={`/services/${service.slug}`}
                          onClick={() => setServicesDropdown(false)}
                          className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.05] transition group"
                        >
                          <div
                            className={`w-7 h-7 rounded-lg ${bgColor} border ${borderColor} flex items-center justify-center ${iconColor} shrink-0 group-hover:scale-110 transition`}
                          >
                            <IconComponent className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-semibold text-zinc-200 group-hover:text-amber-400 transition truncate">
                            {service.title}
                          </span>
                        </Link>
                      );
                    })
                  ) : servicesLoaded ? (
                    <div className="py-5 px-3 flex flex-col items-center text-center gap-1.5">
                      <ShieldAlert className="w-6 h-6 text-red-500" />
                      <div className="text-xs font-bold uppercase tracking-wider text-white">
                        No Active Services
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Services are currently being updated.
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 text-center text-xs text-zinc-400">
                      Loading services...
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Products Dropdown (Temporarily Hidden)
            <div
              className="relative"
              onMouseEnter={() => setProductsDropdown(true)}
              onMouseLeave={() => setProductsDropdown(false)}
            >
              <button
                type="button"
                className="flex items-center gap-1 hover:text-amber-400 py-2 transition-colors cursor-pointer"
              >
                <span>Products</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${
                    productsDropdown ? "rotate-180 text-amber-400" : ""
                  }`}
                />
              </button>

              {productsDropdown && (
                <div className="absolute top-full left-0 w-72 bg-[#121216]/95 backdrop-blur-2xl p-3 rounded-2xl border border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.85)] space-y-1 animate-in fade-in slide-in-from-top-2 duration-150">
                  <Link
                    href="/#products"
                    onClick={(e) => handleNavClick(e, "products")}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.05] transition group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 group-hover:scale-110 transition">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-amber-400 transition">
                        SSX-Crawler Pro™ Robot
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Industrial rooftop &amp; farm crawler
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/#products"
                    onClick={(e) => handleNavClick(e, "products")}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.05] transition group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 group-hover:scale-110 transition">
                      <Droplets className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-400 transition">
                        AquaPure Demineralizer
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Mobile soft-water RO station
                      </div>
                    </div>
                  </Link>
                </div>
              )}
            </div>
            */}

            <Link
              href="/gallery"
              className={`py-2 transition-colors ${
                pathname?.startsWith("/gallery")
                  ? "text-amber-400 font-bold"
                  : "hover:text-amber-400"
              }`}
            >
              Gallery
            </Link>

            <Link
              href="/blogs"
              className={`py-2 transition-colors ${
                pathname?.startsWith("/blogs")
                  ? "text-amber-400 font-bold"
                  : "hover:text-amber-400"
              }`}
            >
              Blogs
            </Link>

            <Link
              href="/about"
              className={`py-2 transition-colors ${
                pathname === "/about"
                  ? "text-amber-400 font-bold"
                  : "hover:text-amber-400"
              }`}
            >
              About
            </Link>

            <Link
              href="/contact"
              className={`py-2 transition-colors ${
                pathname === "/contact"
                  ? "text-amber-400 font-bold"
                  : "hover:text-amber-400"
              }`}
            >
              Contact
            </Link>
          </nav>

          {/* Desktop Right Action Row (Order: My Bookings -> Book Cleaning -> User Icon / Login) */}
          <div className="hidden lg:flex items-center gap-3 shrink-0 whitespace-nowrap">
            {effectiveUser ? (
              <Link
                href="/bookings"
                className={`btn-luxury-secondary whitespace-nowrap text-xs px-4 py-2.5 ${
                  pathname?.startsWith("/bookings")
                    ? "!border-amber-400/70 !text-amber-300"
                    : ""
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>My Bookings</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="btn-luxury-secondary whitespace-nowrap text-xs px-4 py-2.5"
              >
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>My Bookings</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenBooking}
              className="btn-luxury-primary whitespace-nowrap text-xs px-5 py-2.5 tracking-wider"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Book Cleaning</span>
            </button>

            {effectiveUser ? (
              <div
                className="relative"
                ref={accountMenuRef}
                onMouseEnter={() => setAccountDropdown(true)}
                onMouseLeave={() => setAccountDropdown(false)}
              >
                <button
                  type="button"
                  aria-label="Account menu"
                  onClick={() => setAccountDropdown((prev) => !prev)}
                  className="btn-luxury-secondary relative !w-10 !h-10 !p-0 !rounded-full flex items-center justify-center"
                >
                  <User className="w-4 h-4 text-amber-400" />
                  {isStaff && (
                    <span
                      className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#08080A]"
                      title="Staff / Admin Access"
                    />
                  )}
                </button>

                {/* Hover / Click User Account Dropdown */}
                {accountDropdown && (
                  <div className="absolute right-0 top-full pt-2.5 z-50">
                    <div className="w-64 rounded-2xl bg-[#111116]/98 backdrop-blur-2xl border border-white/[0.1] shadow-[0_25px_60px_rgba(0,0,0,0.9)] p-2 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] mb-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">
                            {effectiveUser.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-400/15 text-amber-300 border border-amber-400/25 shrink-0">
                            {effectiveUser.role}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                          {effectiveUser.phone}
                        </div>
                      </div>

                      {isStaff && (
                        <Link
                          href="/admin"
                          onClick={() => setAccountDropdown(false)}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 border border-amber-400/25 transition group"
                        >
                          <span className="flex items-center gap-2.5 text-xs font-bold">
                            <ShieldCheck className="w-4 h-4 text-amber-400" />
                            <span>Admin Portal</span>
                          </span>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        </Link>
                      )}

                      <Link
                        href="/bookings"
                        onClick={() => setAccountDropdown(false)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition ${
                          pathname?.startsWith("/bookings")
                            ? "bg-white/[0.08] text-amber-300"
                            : "hover:bg-white/[0.06] text-zinc-200"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-xs font-semibold">
                          <Calendar className="w-4 h-4 text-amber-400" />
                          <span>My Bookings</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                      </Link>

                      <div className="h-[1px] bg-white/[0.07] my-1" />

                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdown(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="btn-luxury-secondary whitespace-nowrap text-xs px-4 py-2.5"
              >
                <User className="w-3.5 h-3.5 text-amber-400" />
                <span>Login</span>
              </button>
            )}
          </div>

          {/* Mobile Right Controls (Clean, Uncrowded 390px Fit) */}
          <div className="lg:hidden flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 text-[11px] font-black tracking-wide shadow-[0_4px_16px_rgba(245,158,11,0.28)] active:scale-95 transition whitespace-nowrap"
            >
              Book Now
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="w-10 h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-zinc-200 flex items-center justify-center transition"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </header>

      {/* Luxury Full-Height Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-16 sm:top-20 bottom-0 z-50 bg-[#08080A]/98 backdrop-blur-2xl border-t border-white/[0.08] flex flex-col justify-between overflow-y-auto animate-in fade-in duration-150">
          <div className="p-4 sm:p-6 space-y-5">
            {/* Logged-in Account & Role Quick Hub */}
            {effectiveUser && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#14141B] to-[#0D0D12] border border-white/[0.1] space-y-3 shadow-xl">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-300 text-zinc-950 font-black text-sm flex items-center justify-center shrink-0">
                      {effectiveUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {effectiveUser.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-400/15 text-amber-300 border border-amber-400/25 shrink-0">
                          {effectiveUser.role}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-zinc-400 mt-0.5">
                        {effectiveUser.phone}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    title="Sign Out"
                    className="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

                <div className={`grid gap-2 ${isStaff ? "grid-cols-2" : "grid-cols-1"}`}>
                  <Link
                    href="/bookings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.09] text-xs font-bold text-white transition"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    <span>My Bookings</span>
                  </Link>

                  {isStaff && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-xs font-black text-amber-300 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                      <span>Admin Portal</span>
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Items */}
            <div className="space-y-1.5 text-sm font-semibold text-zinc-200">
              {/* Services Accordion */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileServicesOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-white/[0.04] transition"
                >
                  <span className="flex items-center gap-3">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Services</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                      mobileServicesOpen ? "rotate-180 text-amber-400" : ""
                    }`}
                  />
                </button>

                {mobileServicesOpen && (
                  <div className="px-3 pb-3 pt-1 space-y-1 border-t border-white/[0.05] bg-black/30">
                    {dynamicServices.map((service) => {
                      const Icon = resolveServiceIcon(service.icon);
                      return (
                        <Link
                          key={service.id}
                          href={`/services/${service.slug}`}
                          onClick={() => {
                            setMobileServicesOpen(false);
                            setMobileMenuOpen(false);
                          }}
                          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-zinc-300 hover:text-amber-400 hover:bg-white/[0.05] transition"
                        >
                          <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="truncate">{service.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Products & Hardware (Temporarily Hidden)
              <Link
                href="/#products"
                onClick={(e) => handleNavClick(e, "products")}
                className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition"
              >
                <span className="flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-amber-400" />
                  <span>Products &amp; Hardware</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </Link>
              */}

              <Link
                href="/gallery"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition ${
                  pathname?.startsWith("/gallery")
                    ? "bg-amber-400/10 border-amber-400/30 text-amber-300"
                    : "bg-white/[0.03] border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Images className="w-4 h-4 text-amber-400" />
                  <span>Field Gallery</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/blogs"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition ${
                  pathname?.startsWith("/blogs")
                    ? "bg-amber-400/10 border-amber-400/30 text-amber-300"
                    : "bg-white/[0.03] border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Newspaper className="w-4 h-4 text-amber-400" />
                  <span>Blogs &amp; Insights</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/#reviews"
                onClick={(e) => handleNavClick(e, "reviews")}
                className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition"
              >
                <span className="flex items-center gap-3">
                  <Star className="w-4 h-4 text-amber-400" />
                  <span>Customer Reviews</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition ${
                  pathname === "/about"
                    ? "bg-amber-400/10 border-amber-400/30 text-amber-300"
                    : "bg-white/[0.03] border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Info className="w-4 h-4 text-amber-400" />
                  <span>About SolarShineX</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </Link>

              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition ${
                  pathname === "/contact"
                    ? "bg-amber-400/10 border-amber-400/30 text-amber-300"
                    : "bg-white/[0.03] border-white/[0.06] hover:border-white/[0.12]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-amber-400" />
                  <span>Contact Us</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </Link>

              {!effectiveUser && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLogin();
                  }}
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition text-left"
                >
                  <span className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-amber-400" />
                    <span>My Bookings</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-zinc-500" />
                </button>
              )}
            </div>
          </div>

          {/* Bottom Pinned Action Bar */}
          <div className="p-4 sm:p-6 pt-3 border-t border-white/[0.08] bg-[#0A0A0E] space-y-2.5">
            {!effectiveUser && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="w-full py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-bold text-white flex items-center justify-center gap-2 transition"
              >
                <User className="w-4 h-4 text-amber-400" />
                <span>Login with Mobile OTP</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenBooking();
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 text-xs font-black tracking-wide uppercase shadow-[0_8px_28px_rgba(245,158,11,0.3)] flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Instant Cleaning</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
