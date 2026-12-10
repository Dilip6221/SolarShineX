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
  const [hoveredServiceId, setHoveredServiceId] = useState<string | number | null>(null);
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
        setServicesDropdown(false);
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
  const activePreviewService =
    dynamicServices.find((s) => s.id === hoveredServiceId) || dynamicServices[0] || null;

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
              width={280}
              height={80}
              className="h-12 sm:h-[60px] lg:h-[66px] w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] drop-shadow-[0_4px_20px_rgba(245,158,11,0.22)]"
              priority
            />
          </Link>

          {/* Desktop Center Navigation (Clean Single-Line Airy Spacing) */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-[15px] xl:text-base font-bold tracking-wide text-zinc-200 whitespace-nowrap">
            {/* Services Luxury Split-Preview Mega Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => {
                setServicesDropdown(true);
                if (!hoveredServiceId && dynamicServices[0]) {
                  setHoveredServiceId(dynamicServices[0].id);
                }
              }}
              onMouseLeave={() => setServicesDropdown(false)}
            >
              <button
                type="button"
                onClick={() => setServicesDropdown(true)}
                aria-expanded={servicesDropdown}
                className={`flex items-center gap-1.5 py-2 transition-colors cursor-pointer ${
                  servicesDropdown ? "text-amber-400" : "hover:text-amber-400"
                }`}
              >
                <span>Services</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-75 transition-transform duration-300 ${
                    servicesDropdown ? "rotate-180 text-amber-400" : ""
                  }`}
                />
              </button>

              {servicesDropdown && (
                <div className="absolute top-full -left-10 xl:-left-8 pt-2.5 z-50 lg:w-[620px] xl:w-[680px]">
                  <div className="animate-ssx-dropdown relative overflow-hidden rounded-3xl bg-[#0D0D12]/96 backdrop-blur-3xl border border-amber-400/20 shadow-[0_28px_70px_rgba(0,0,0,0.92),0_0_40px_rgba(245,158,11,0.08)]">
                    {/* Top Solar Gold Light Hairline & Ambient Glow */}
                    <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400/75 to-transparent pointer-events-none" />
                    <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

                    {dynamicServices.length > 0 ? (
                      <>
                        <div className="grid grid-cols-12">
                          {/* Left Column: Kinetic Service Catalog Rows */}
                          <div className="col-span-7 p-3 border-r border-white/[0.06] space-y-1 max-h-[520px] overflow-y-auto">
                            <div className="px-2.5 pb-1.5 flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-400/80">
                                Precision Cleaning Catalog
                              </span>
                              <span className="text-[10px] font-mono text-zinc-500">
                                {dynamicServices.length} Services
                              </span>
                            </div>

                            {dynamicServices.map((service, idx) => {
                              const IconComponent = resolveServiceIcon(service.icon);
                              const iconColor = service.iconColor || "text-amber-400";
                              const bgColor = service.bgColor || "bg-amber-500/10";
                              const borderColor = service.borderColor || "border-amber-500/20";
                              const isHighlighted = activePreviewService?.id === service.id;

                              return (
                                <Link
                                  key={service.id}
                                  href={`/services/${service.slug}`}
                                  onMouseEnter={() => setHoveredServiceId(service.id)}
                                  onFocus={() => setHoveredServiceId(service.id)}
                                  onClick={() => setServicesDropdown(false)}
                                  style={{ animationDelay: `${idx * 35}ms` }}
                                  className={`animate-ssx-menu-item ssx-sheen flex items-center justify-between gap-3 px-3 py-2 rounded-2xl border transition-all duration-200 group ${
                                    isHighlighted
                                      ? "bg-gradient-to-r from-amber-400/14 via-amber-500/5 to-transparent border-amber-400/35 shadow-[0_6px_20px_rgba(245,158,11,0.1)]"
                                      : "border-transparent hover:bg-white/[0.04]"
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div
                                      className={`w-8 h-8 rounded-xl ${bgColor} border ${borderColor} flex items-center justify-center ${iconColor} shrink-0 transition-transform duration-300 ${
                                        isHighlighted ? "scale-105" : "group-hover:scale-105"
                                      }`}
                                    >
                                      <IconComponent className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                      <div
                                        className={`text-xs font-bold truncate transition-colors ${
                                          isHighlighted
                                            ? "text-amber-300"
                                            : "text-zinc-100 group-hover:text-amber-300"
                                        }`}
                                      >
                                        {service.title}
                                      </div>
                                      {(service.tagline || service.shortDesc || service.duration) && (
                                        <div className="text-[10px] text-zinc-400 font-normal truncate mt-0.5">
                                          {service.tagline || service.shortDesc || service.duration}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <ArrowRight
                                      className={`w-3.5 h-3.5 transition-all duration-200 ${
                                        isHighlighted
                                          ? "text-amber-400 translate-x-0.5 opacity-100"
                                          : "text-zinc-500 -translate-x-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-0"
                                      }`}
                                    />
                                  </div>
                                </Link>
                              );
                            })}
                          </div>

                          {/* Right Column: Live Interactive Spotlight Card */}
                          <div className="col-span-5 p-4 bg-gradient-to-b from-[#13131A]/90 to-[#09090D] flex flex-col justify-between gap-3">
                            {activePreviewService && (
                              <div className="space-y-3">
                                <div className="relative h-36 rounded-2xl overflow-hidden border border-white/[0.08] bg-zinc-900 group/preview">
                                  {activePreviewService.coverImageUrl ? (
                                    <img
                                      key={activePreviewService.id}
                                      src={activePreviewService.coverImageUrl}
                                      alt={activePreviewService.title}
                                      className="w-full h-full object-cover transition-transform duration-500 group-hover/preview:scale-105 animate-in fade-in duration-200"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-amber-500/20 via-zinc-900 to-black flex items-center justify-center">
                                      <Sparkles className="w-8 h-8 text-amber-400/70" />
                                    </div>
                                  )}
                                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/25 to-transparent" />
                                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                                    {activePreviewService.badge ? (
                                      <span className="px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-amber-400/30 text-[9px] font-black uppercase tracking-wider text-amber-300">
                                        {activePreviewService.badge}
                                      </span>
                                    ) : (
                                      <span />
                                    )}
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="text-sm font-black text-white leading-snug">
                                    {activePreviewService.title}
                                  </div>
                                  <p className="text-[11px] font-normal text-zinc-400 leading-relaxed line-clamp-2 whitespace-normal">
                                    {activePreviewService.shortDesc ||
                                      activePreviewService.description}
                                  </p>
                                  {activePreviewService.duration && (
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-300 mt-1">
                                      <Droplets className="w-3 h-3" />
                                      <span>{activePreviewService.duration} • &lt; 30 PPM RO</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {activePreviewService && (
                              <div className="flex items-center gap-2 pt-1">
                                <Link
                                  href={`/services/${activePreviewService.slug}`}
                                  onClick={() => setServicesDropdown(false)}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-[11px] font-black transition shadow-md"
                                >
                                  <span>Explore Details</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setServicesDropdown(false);
                                    onOpenBooking();
                                  }}
                                  className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white text-[11px] font-bold transition cursor-pointer"
                                >
                                  Book
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Bottom Concierge Strip */}
                        <div className="px-4 py-2.5 bg-[#08080B] border-t border-white/[0.06] flex items-center justify-between gap-3">
                          <span className="text-[11px] font-medium text-zinc-400">
                            Pure Deionized Water &amp; Aerial Thermal Audits
                          </span>
                          <Link
                            href="/#services"
                            onClick={(e) => {
                              setServicesDropdown(false);
                              handleNavClick(e, "services");
                            }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-400 hover:text-amber-300 transition group"
                          >
                            <span>View All Services</span>
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </div>
                      </>
                    ) : servicesLoaded ? (
                      <div className="py-8 px-4 flex flex-col items-center text-center gap-1.5">
                        <ShieldAlert className="w-6 h-6 text-red-500" />
                        <div className="text-xs font-bold uppercase tracking-wider text-white">
                          No Active Services
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Services are currently being updated.
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-xs text-zinc-400">
                        Loading services...
                      </div>
                    )}
                  </div>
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
                  <div className="px-3 pb-3 pt-2 space-y-1.5 border-t border-white/[0.06] bg-black/40 animate-ssx-dropdown">
                    <Link
                      href="/#services"
                      onClick={(e) => {
                        setMobileServicesOpen(false);
                        handleNavClick(e, "services");
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-400/15 border border-amber-400/30 text-xs font-black text-amber-300"
                    >
                      <span>View All Services</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {dynamicServices.map((service, idx) => {
                      const Icon = resolveServiceIcon(service.icon);
                      return (
                        <Link
                          key={service.id}
                          href={`/services/${service.slug}`}
                          onClick={() => {
                            setMobileServicesOpen(false);
                            setMobileMenuOpen(false);
                          }}
                          style={{ animationDelay: `${idx * 35}ms` }}
                          className="animate-ssx-menu-item flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] text-xs text-zinc-200 hover:text-amber-300 hover:border-amber-400/30 hover:bg-amber-400/5 transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                              <Icon className="w-3.5 h-3.5 text-amber-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold truncate">{service.title}</div>
                              {service.duration && (
                                <div className="text-[10px] text-zinc-500 truncate">{service.duration}</div>
                              )}
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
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
