"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  Wrench,
  MessageSquare,
  Users,
  Settings,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Database,
  Bell,
  UserCheck,
  Lock,
  Newspaper,
} from "lucide-react";
import InactivityLogout from "@/components/admin/InactivityLogout";

interface AdminUser {
  id?: number | string;
  name: string;
  phone: string;
  email?: string | null;
  role: "ADMIN" | "TECHNICIAN" | "CUSTOMER";
}

const NAV_ITEMS = [
  {
    label: "Executive Dashboard",
    techLabel: "Operations Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    badge: null,
    roles: ["ADMIN", "TECHNICIAN"],
  },
  {
    label: "Bookings & Dispatch",
    techLabel: "Site Dispatch & Cleanings",
    href: "/admin/bookings",
    icon: Calendar,
    badge: null,
    roles: ["ADMIN", "TECHNICIAN"],
  },
  {
    label: "Services Catalog",
    techLabel: "Services (View Only)",
    href: "/admin/services",
    icon: Wrench,
    badge: "Dynamic",
    techBadge: "Read-Only",
    roles: ["ADMIN", "TECHNICIAN"],
  },
  {
    label: "Inquiries & Leads",
    techLabel: "Inspection Leads",
    href: "/admin/inquiries",
    icon: MessageSquare,
    badge: null,
    roles: ["ADMIN", "TECHNICIAN"],
  },
  {
    label: "Blogs & Insights",
    techLabel: "Articles & News",
    href: "/admin/blogs",
    icon: Newspaper,
    badge: "CMS",
    roles: ["ADMIN"],
  },
  {
    label: "Users & RBAC",
    techLabel: "Users & RBAC",
    href: "/admin/users",
    icon: Users,
    badge: "Admin",
    roles: ["ADMIN"], // Strict: Hidden for TECHNICIAN
  },
  {
    label: "System & Settings",
    techLabel: "System & Settings",
    href: "/admin/settings",
    icon: Settings,
    badge: null,
    roles: ["ADMIN"], // Strict: Hidden for TECHNICIAN
  },
];

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Fetch authenticated admin user
  useEffect(() => {
    // 1. Instant check from localStorage
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.phone) {
          setCurrentUser(parsed);
        }
      }
    } catch {}

    // 2. Revalidate with server
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          try {
            localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
          } catch {}
        } else {
          // Fallback admin session profile for operations
          setCurrentUser({
            name: "Dilip Bera",
            phone: "+91 9313015917",
            role: "ADMIN",
          });
        }
      })
      .catch(() => {
        setCurrentUser({
          name: "Operations Admin",
          phone: "+91 9313015917",
          role: "ADMIN",
        });
      })
      .finally(() => {
        setLoadingUser(false);
      });
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/");
  };

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname]);

  // Customer role redirect (customers cannot enter admin operations portal)
  useEffect(() => {
    if (!loadingUser && currentUser?.role === "CUSTOMER") {
      router.push("/");
    }
  }, [loadingUser, currentUser, router]);

  const userRole = currentUser?.role || "ADMIN";
  const isTechnician = userRole === "TECHNICIAN";
  const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  const currentNav =
    visibleNavItems.find(
      (item) => item.href === pathname || (item.href !== "/admin" && pathname.startsWith(item.href))
    ) || visibleNavItems[0] || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row antialiased selection:bg-amber-400 selection:text-slate-950">
      {/* 30-Minute Inactivity Auto-Logout Security Watchdog */}
      <InactivityLogout timeoutMinutes={30} warningSeconds={60} onLogout={handleLogout} />

      {/* MOBILE HEADER (Small Screen Only) */}
      <div className="lg:hidden sticky top-0 z-50 flex items-center justify-between px-4 h-16 bg-slate-900/95 backdrop-blur-xl border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition"
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link href="/admin" className="inline-block" title="Admin Operations Dashboard">
            <Image
              src="/solarshinexmain.png"
              alt="SolarShineX"
              width={140}
              height={36}
              className="h-8 w-auto object-contain"
            />
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              isTechnician
                ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
            }`}
          >
            {isTechnician ? "STAFF / TECHNICIAN" : "ADMIN"}
          </span>
          <Link
            href="/"
            className="p-2 rounded-xl text-slate-400 hover:text-white transition"
            title="Website"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* MOBILE DRAWER BACKDROP */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden animate-in fade-in duration-200"
        />
      )}

      {/* SIDEBAR NAVIGATION (Desktop + Mobile Drawer) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Brand Block */}
        <div>
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
            <Link href="/admin" className="group flex items-center gap-2" title="SolarShineX Admin Dashboard">
              <Image
                src="/solarshinexmain.png"
                alt="SolarShineX Logo"
                width={170}
                height={45}
                className="h-10 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>
            <div className="hidden lg:block">
              <span className="text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                Hub
              </span>
            </div>
          </div>

          {/* Quick Breadcrumb / Platform Title */}
          <div className="px-5 py-3 border-b border-slate-800/40 bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-slate-500 text-[10px]">
              Operations &amp; RBAC
            </span>
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>MySQL 3306</span>
            </div>
          </div>

          {/* Navigation Menu (Filtered by RBAC Role) */}
          <nav className="p-3 space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              const itemLabel = isTechnician && item.techLabel ? item.techLabel : item.label;
              const itemBadge = isTechnician && item.techBadge ? item.techBadge : item.badge;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition group ${
                    isActive
                      ? "bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20 font-black"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition ${
                        isActive
                          ? "text-slate-950"
                          : "text-slate-400 group-hover:text-amber-400"
                      }`}
                    />
                    <span>{itemLabel}</span>
                  </div>

                  {itemBadge && (
                    <span
                      className={`text-[9px] uppercase tracking-wider px-1.5 py-0.2 rounded font-bold ${
                        isActive
                          ? "bg-slate-950/20 text-slate-950"
                          : isTechnician
                          ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                          : "bg-slate-800 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {itemBadge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Website Link */}
        <div className="p-3 border-t border-slate-800 space-y-2 bg-slate-950/50">
          {/* Current User Card */}
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                  isTechnician
                    ? "bg-cyan-400/10 border-cyan-400/20 text-cyan-400"
                    : "bg-amber-400/10 border-amber-400/20 text-amber-400"
                }`}
              >
                {currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : isTechnician ? "TC" : "AD"}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {currentUser?.name || (isTechnician ? "Field Technician" : "Admin Operator")}
                </div>
                <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                  <span>{currentUser?.phone || "+91 9313015917"}</span>
                  <span className="text-zinc-600">•</span>
                  <span
                    className={`font-black uppercase text-[9px] px-1 rounded ${
                      isTechnician ? "text-cyan-400 bg-cyan-950/60" : "text-amber-400 bg-amber-950/60"
                    }`}
                  >
                    {currentUser?.role || "ADMIN"}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Exit to Website */}
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/80 transition border border-slate-800/60"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </aside>

      {/* MAIN VIEWPORT WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* DESKTOP TOP BAR */}
        <header className="hidden lg:flex items-center justify-between px-8 h-20 bg-slate-900/60 backdrop-blur-xl border-b border-slate-800/80 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-medium">SolarShineX Portal</span>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <h1 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{currentNav.label}</span>
              {currentNav.badge && (
                <span className="text-[10px] uppercase font-mono px-2 py-0.2 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                  {currentNav.badge}
                </span>
              )}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-amber-400 font-mono"
              title="Session automatically logs out after 30 minutes of zero activity"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>30m Auto-Lock Active</span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Production MySQL Cluster</span>
            </div>

            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 hover:text-white transition font-medium border border-slate-700"
            >
              <span>Live Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
            </Link>

            <div className="h-4 w-[1px] bg-slate-800" />

            <div className="flex items-center gap-2 text-xs">
              <div
                className={`w-7 h-7 rounded-full font-bold flex items-center justify-center text-[10px] ${
                  isTechnician ? "bg-cyan-400 text-slate-950" : "bg-amber-400 text-slate-950"
                }`}
              >
                {currentUser?.name ? currentUser.name.slice(0, 1).toUpperCase() : isTechnician ? "T" : "A"}
              </div>
              <span className="font-bold text-white">
                {currentUser?.name || (isTechnician ? "Field Technician" : "Dilip Bera")}
              </span>
              <span
                className={`px-1.5 py-0.2 text-[9px] uppercase font-bold rounded ${
                  isTechnician
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                    : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                }`}
              >
                {isTechnician ? "STAFF / TECHNICIAN" : currentUser?.role || "ADMIN"}
              </span>
            </div>
          </div>
        </header>

        {/* DYNAMIC SUB-PAGE CONTENT INJECTION */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
            <span>Loading SolarShineX Platform...</span>
          </div>
        </div>
      }
    >
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
