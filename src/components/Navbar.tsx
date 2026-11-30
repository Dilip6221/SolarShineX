"use client";

import { useState, useEffect } from "react";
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
  Flame,
  ShieldCheck,
  ArrowRight,
  Sparkles,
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
  const [dynamicServices, setDynamicServices] = useState<DynamicService[]>([]);
  const [effectiveUser, setEffectiveUser] = useState(currentUser);

  // Sync effectiveUser with currentUser and localStorage
  useEffect(() => {
    if (currentUser) {
      setEffectiveUser(currentUser);
    } else {
      try {
        const stored = localStorage.getItem("ssx_user_session");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.phone) {
            setEffectiveUser(parsed);
          } else {
            setEffectiveUser(null);
          }
        } else {
          setEffectiveUser(null);
        }
      } catch {
        setEffectiveUser(null);
      }
    }
  }, [currentUser]);

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (data?.services && Array.isArray(data.services)) {
          setDynamicServices(data.services);
        }
      })
      .catch(() => {});
  }, []);

  const pathname = usePathname();
  const router = useRouter();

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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#08080A]/90 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.75)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-24">
            {/* Main Brand Logo - High Resolution White & Gold */}
            <Link href="/" className="flex items-center py-2 group">
              <Image
                src="/solarshinexmain.png"
                alt="SolarShineX - Solar Cleaning & Maintenance"
                width={280}
                height={80}
                className="h-14 sm:h-16 w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_4px_24px_rgba(245,158,11,0.25)]"
                priority
              />
            </Link>

            {/* Desktop Navigation Links (Luxury Light on Obsidian) */}
            <nav className="hidden xl:flex items-center gap-8 text-[13px] font-bold tracking-wide text-zinc-200">
              {/* 1. Services Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setServicesDropdown(true)}
                onMouseLeave={() => setServicesDropdown(false)}
              >
                <button className="flex items-center gap-1 hover:text-amber-400 py-2 transition-colors">
                  <span>Services</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70 group-hover:rotate-180 transition-transform" />
                </button>

                {servicesDropdown && (
                  <div className="absolute top-full left-0 w-84 bg-[#121216]/98 backdrop-blur-2xl p-3 rounded-2xl border border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.85)] space-y-1 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[460px] overflow-y-auto">
                    {dynamicServices.length > 0 ? (
                      dynamicServices.map((service) => {
                        const IconComponent = resolveServiceIcon(service.icon);
                        const iconColor = service.iconColor || "text-amber-400";
                        const bgColor = service.bgColor || "bg-amber-500/10";
                        const borderColor = service.borderColor || "border-amber-500/20";

                        return (
                          <Link
                            key={service.id}
                            href="/#services"
                            onClick={(e) => handleNavClick(e, "services")}
                            className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.05] transition group"
                          >
                            <div
                              className={`w-8 h-8 rounded-lg ${bgColor} border ${borderColor} flex items-center justify-center ${iconColor} shrink-0 mt-0.5 group-hover:scale-110 transition`}
                            >
                              <IconComponent className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-white group-hover:text-amber-400 transition truncate">
                                  {service.title}
                                </span>
                                {service.badge && (
                                  <span className="text-[9px] uppercase px-1.5 py-0.2 rounded-full font-bold bg-amber-400/10 text-amber-400 border border-amber-400/20 shrink-0">
                                    {service.badge}
                                  </span>
                                )}
                              </div>
                              {service.shortDesc && (
                                <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                                  {service.shortDesc}
                                </div>
                              )}
                            </div>
                          </Link>
                        );
                      })
                    ) : (
                      <div className="p-3 text-center text-xs text-zinc-400">Loading services...</div>
                    )}

                    <div className="pt-2 border-t border-white/[0.06] mt-2 px-1">
                      <Link
                        href="/#services"
                        onClick={(e) => handleNavClick(e, "services")}
                        className="flex items-center justify-between text-[11px] font-bold text-amber-400 hover:text-amber-300 transition"
                      >
                        <span>Explore All Technical Capabilities</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Product Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setProductsDropdown(true)}
                onMouseLeave={() => setProductsDropdown(false)}
              >
                <button className="flex items-center gap-1 hover:text-amber-400 py-2 transition-colors">
                  <span>Product</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70 group-hover:rotate-180 transition-transform" />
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
                        <div className="text-[11px] text-zinc-400">Industrial rooftop &amp; farm crawler</div>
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
                        <div className="text-[11px] text-zinc-400">Mobile soft-water RO station</div>
                      </div>
                    </Link>
                  </div>
                )}
              </div>

              {/* 3. Blogs */}
              <Link
                href="/blogs"
                className={`py-2 transition-colors ${
                  pathname?.startsWith("/blogs")
                    ? "text-amber-400 font-extrabold"
                    : "hover:text-amber-400"
                }`}
              >
                Blogs
              </Link>

              {/* 4. About Us */}
              <Link
                href="/#about"
                onClick={(e) => handleNavClick(e, "about")}
                className="hover:text-amber-400 transition-colors"
              >
                About Us
              </Link>

              {/* 5. Contact Us */}
              <Link href="/contact" className="hover:text-amber-400 transition-colors">
                Contact Us
              </Link>
            </nav>

            {/* Desktop Right CTA Row (Admin Button + Login + Booking) */}
            <div className="hidden lg:flex items-center gap-3.5">
              {/* Admin Portal Quick Access Button (for ADMIN and TECHNICIAN roles) */}
              {(effectiveUser?.role === "ADMIN" || effectiveUser?.role === "TECHNICIAN") && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/10 hover:from-amber-400 hover:to-yellow-400 text-amber-400 hover:text-slate-950 border border-amber-400/40 text-xs font-black shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all group"
                  title="Open Admin Operations Platform"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400 group-hover:text-slate-950 transition-colors" />
                  <span>Admin Portal</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
                </Link>
              )}

              {/* 6. Login Button / Profile */}
              {effectiveUser ? (
                <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-white/[0.08] border border-white/[0.12] shadow-sm backdrop-blur-md">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-yellow-400 text-black flex items-center justify-center font-black text-xs shadow-sm">
                    {effectiveUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left text-xs">
                    <div className="font-bold text-white leading-none">{effectiveUser.name}</div>
                    <div className="text-[10px] text-amber-400 font-semibold leading-none mt-1">
                      {effectiveUser.phone}
                    </div>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Logout"
                    className="ml-2 p-1 text-zinc-400 hover:text-red-400 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={onOpenLogin}
                  className="btn-luxury-secondary text-xs px-4 py-2.5"
                >
                  <User className="w-3.5 h-3.5 text-amber-400" />
                  <span>Login</span>
                </button>
              )}

              {/* 7. Booking Button */}
              <button
                onClick={onOpenBooking}
                className="btn-luxury-primary text-xs px-5 py-2.5 tracking-wider"
              >
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Book Cleaning</span>
              </button>
            </div>

            {/* Mobile Menu Hamburger */}
            <div className="xl:hidden flex items-center gap-2">
              {/* Quick Admin Access Badge on Mobile Header */}
              {(effectiveUser?.role === "ADMIN" || effectiveUser?.role === "TECHNICIAN") && (
                <Link
                  href="/admin"
                  className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center gap-1 shadow-md active:scale-95 transition"
                  title="Open Admin Operations Platform"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
                  <span>Admin</span>
                </Link>
              )}

              <button
                onClick={onOpenBooking}
                className="btn-luxury-primary text-[11px] px-3.5 py-1.5"
              >
                Book
              </button>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 transition"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer (Luxury Obsidian Frosted) */}
          {mobileMenuOpen && (
            <div className="xl:hidden py-5 border-t border-white/[0.08] space-y-2 text-sm font-bold text-zinc-200 animate-in fade-in duration-200">
              {/* Operations Hub Card for Admin & Staff inside Mobile Drawer */}
              {(effectiveUser?.role === "ADMIN" || effectiveUser?.role === "TECHNICIAN") && (
                <div className="p-3 mb-2 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/5 border border-amber-400/30 flex items-center justify-between shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <span>Admin Platform</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      </div>
                      <div className="text-[10px] text-amber-400 font-semibold">{effectiveUser.role} Access Active</div>
                    </div>
                  </div>
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1 shadow-md transition"
                  >
                    <span>Enter</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}
              {/* Services Collapsible in Mobile Drawer */}
              <div>
                <button
                  onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.05] transition"
                >
                  <span>Services</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                      mobileServicesOpen ? "rotate-180 text-amber-400" : ""
                    }`}
                  />
                </button>
                {mobileServicesOpen && (
                  <div className="pl-3 pr-2 py-1 space-y-1 bg-white/[0.02] rounded-xl my-1 border border-white/[0.05]">
                    {dynamicServices.map((service) => {
                      const Icon = resolveServiceIcon(service.icon);
                      return (
                        <Link
                          key={service.id}
                          href="/#services"
                          onClick={(e) => handleNavClick(e, "services")}
                          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-zinc-300 hover:text-amber-400 hover:bg-white/[0.04] transition"
                        >
                          <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="truncate">{service.title}</span>
                          {service.badge && (
                            <span className="ml-auto text-[8px] uppercase px-1.5 py-0.5 rounded font-bold bg-amber-400/10 text-amber-400">
                              {service.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                    <Link
                      href="/#services"
                      onClick={(e) => handleNavClick(e, "services")}
                      className="block px-2.5 py-2 text-[11px] font-bold text-amber-400 hover:text-amber-300"
                    >
                      View All Services Section →
                    </Link>
                  </div>
                )}
              </div>
              <Link
                href="/#products"
                onClick={(e) => handleNavClick(e, "products")}
                className="block px-3 py-2.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.05]"
              >
                Product
              </Link>
              <Link
                href="/blogs"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-xl transition ${
                  pathname?.startsWith("/blogs")
                    ? "text-amber-400 font-extrabold bg-white/[0.05]"
                    : "text-zinc-300 hover:text-white hover:bg-white/[0.05]"
                }`}
              >
                Blogs
              </Link>
              <Link
                href="/#about"
                onClick={(e) => handleNavClick(e, "about")}
                className="block px-3 py-2.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.05]"
              >
                About Us
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.05]"
              >
                Contact Us
              </Link>

              <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
                {effectiveUser ? (
                  <div className="flex justify-between items-center px-4 py-2.5 bg-white/[0.05] rounded-xl border border-white/[0.08]">
                    <span className="text-xs font-bold text-amber-400">
                      Logged in: {effectiveUser.phone}
                    </span>
                    <button
                      onClick={() => {
                        onLogout();
                        setMobileMenuOpen(false);
                      }}
                      className="text-xs text-red-400 hover:text-red-300 font-bold"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenLogin();
                    }}
                    className="btn-luxury-secondary w-full py-3 text-xs"
                  >
                    Login (Mobile OTP)
                  </button>
                )}

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenBooking();
                  }}
                  className="btn-luxury-primary w-full py-3.5 text-xs tracking-wider"
                >
                  Book Instant Cleaning
                </button>
              </div>
            </div>
          )}
        </div>
      </header>
    );
  }
