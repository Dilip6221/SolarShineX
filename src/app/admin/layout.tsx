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
  ShieldAlert,
  Sparkles,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  FolderKanban,
  Database,
  Bell,
  UserCheck,
  Lock,
  Newspaper,
  Phone,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Star,
  Clock,
  Images,
} from "lucide-react";
import InactivityLogout from "@/components/admin/InactivityLogout";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";

interface AdminUser {
  id?: number | string;
  name: string;
  phone: string;
  email?: string | null;
  role: "ADMIN" | "TECHNICIAN" | "CUSTOMER";
}

interface NavItem {
  label: string;
  techLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string | null;
  techBadge?: string;
  roles: ("ADMIN" | "TECHNICIAN")[];
}

const TOP_NAV_ITEMS: NavItem[] = [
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
    label: "Inquiries & Leads",
    techLabel: "Inspection Leads",
    href: "/admin/inquiries",
    icon: MessageSquare,
    badge: null,
    roles: ["ADMIN", "TECHNICIAN"],
  },
];

const MANAGE_NAV_ITEMS: NavItem[] = [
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
    label: "Blogs & Insights",
    techLabel: "Articles & News",
    href: "/admin/blogs",
    icon: Newspaper,
    badge: "CMS",
    roles: ["ADMIN"],
  },
  {
    label: "Google Reviews",
    techLabel: "Google Reviews",
    href: "/admin/reviews",
    icon: Star,
    badge: "Sync",
    roles: ["ADMIN"],
  },
  {
    label: "About Timeline",
    techLabel: "About Timeline",
    href: "/admin/timeline",
    icon: Clock,
    badge: "About",
    roles: ["ADMIN"],
  },
  {
    label: "Field Gallery",
    techLabel: "Field Gallery",
    href: "/admin/gallery",
    icon: Images,
    badge: "Media",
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
];

const BOTTOM_NAV_ITEMS: NavItem[] = [
  {
    label: "System & Settings",
    techLabel: "System & Settings",
    href: "/admin/settings",
    icon: Settings,
    badge: null,
    roles: ["ADMIN"], // Strict: Hidden for TECHNICIAN
  },
];

const ALL_NAV_ITEMS: NavItem[] = [
  ...TOP_NAV_ITEMS,
  ...MANAGE_NAV_ITEMS,
  ...BOTTOM_NAV_ITEMS,
];

// --- Dedicated Staff & Operations Portal Login Screen ---
function StaffAuthLockscreen({
  onLoginSuccess,
  sessionExpiredNotice = false,
}: {
  onLoginSuccess: (user: AdminUser) => void;
  sessionExpiredNotice?: boolean;
}) {
  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDevOtp(null);

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to send verification code");
      }

      setStep("OTP");
      setCountdown(60);
      if (data.devOtp) {
        setDevOtp(data.devOtp);
      }
    } catch (err: any) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 4) {
      setError("Please enter the 4-digit verification code");
      return;
    }

    setLoading(true);
    try {
      const cleanPhone = phone.replace(/\D/g, "").slice(-10);
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone, otp: cleanOtp }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Invalid verification code");
      }

      const role = data?.user?.role;
      if (role !== "ADMIN" && role !== "TECHNICIAN") {
        // Customer accounts are NOT authorized for staff portal
        await fetch("/api/auth/logout", { method: "POST" });
        throw new Error(
          "Access Denied: This mobile number is registered as a Customer account. Only authorized Staff and Admin accounts can access the operations dashboard."
        );
      }

      // Valid staff session established
      try {
        localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
        localStorage.setItem("ssx_admin_last_activity", Date.now().toString());
      } catch {}
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080A] text-zinc-100 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden select-none">
      {/* Ambient background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Brand Logo */}
      <Link href="/" className="inline-block mb-8 group" title="Return to SolarShineX Website">
        <Image
          src="/solarshinexmain.png"
          alt="SolarShineX"
          width={200}
          height={50}
          className="h-10 w-auto object-contain transition-transform group-hover:scale-105"
          priority
        />
      </Link>

      {/* Auth Card */}
      <div className="w-full max-w-md bg-[#0F0F13]/90 border border-white/[0.08] rounded-3xl p-6 sm:p-8 backdrop-blur-2xl shadow-2xl shadow-black relative z-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-400/10 text-amber-400 border border-amber-400/20 mb-3">
            <Lock className="w-3 h-3 text-amber-400" />
            <span>Staff Portal Security</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Operations &amp; Admin Sign-In
          </h1>
          <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
            Restricted to authorized SolarShineX administrators and operations dispatch personnel.
          </p>
        </div>

        {sessionExpiredNotice && !error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-start gap-2.5 animate-in fade-in">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div className="flex-1 leading-relaxed">
              Your previous Admin / Technician session expired due to inactivity (30 min) or shift limit (8 hrs). Please verify OTP to sign back in.
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2.5 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        {step === "PHONE" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Staff Mobile Number
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-xs font-bold text-zinc-400 select-none">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="98765 43210"
                  className="w-full pl-12 pr-4 py-3 bg-[#101015]/90 border border-white/[0.08] rounded-xl text-sm font-semibold text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition"
                  required
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phone.replace(/\D/g, "").length !== 10}
              className="w-full py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-900 disabled:text-zinc-600 disabled:cursor-not-allowed text-zinc-950 text-xs font-bold uppercase tracking-wider transition shadow-lg shadow-amber-400/15 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Requesting Access Code...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Send Secure Access Code</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Enter 4-Digit Verification Code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStep("PHONE");
                    setOtp("");
                    setError(null);
                  }}
                  className="text-[11px] text-amber-400 hover:underline cursor-pointer"
                >
                  Change Number
                </button>
              </div>

              <div className="text-[11px] text-zinc-400 mb-2">
                Sent to <span className="text-white font-mono font-semibold">+91 {phone}</span>
              </div>

              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="• • • •"
                className="w-full py-3 text-center tracking-[0.6em] bg-[#101015]/90 border border-white/[0.08] rounded-xl text-lg font-mono font-bold text-amber-400 placeholder-zinc-700 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition"
                required
                autoFocus
              />

              {devOtp && (
                <div className="mt-2.5 p-2 rounded-xl bg-amber-400/10 border border-amber-400/20 text-[11px] text-amber-300 flex items-center justify-between">
                  <span>Demo/Dev Code:</span>
                  <span className="font-mono font-black text-amber-400 tracking-wider">
                    {devOtp}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 4}
              className="w-full py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-zinc-900 disabled:text-zinc-600 disabled:cursor-not-allowed text-zinc-950 text-xs font-bold uppercase tracking-wider transition shadow-lg shadow-amber-400/15 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify &amp; Unlock Operations</span>
                </>
              )}
            </button>

            <div className="text-center pt-2">
              {countdown > 0 ? (
                <span className="text-[11px] text-zinc-500">
                  Resend code in <span className="font-mono text-zinc-400">{countdown}s</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="text-[11px] text-amber-400 hover:underline flex items-center justify-center gap-1 mx-auto cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Resend Verification Code</span>
                </button>
              )}
            </div>
          </form>
        )}

        {/* Return to Public Website */}
        <div className="mt-6 pt-5 border-t border-white/[0.08] text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </div>

      {/* Security badge footer */}
      <div className="mt-8 text-[11px] text-zinc-500 flex items-center gap-2">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span>End-to-End Encrypted Session • MySQL RBAC Audit Logging</span>
      </div>
    </div>
  );
}

// --- Customer Access Denied Notice ---
function CustomerAccessDenied({
  user,
  onLogout,
}: {
  user: AdminUser;
  onLogout: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#08080A] text-zinc-100 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden select-none">
      <div className="w-full max-w-md bg-[#0F0F13]/90 border border-red-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-2xl shadow-2xl shadow-black relative z-10 text-center">
        <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4 text-red-400">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <h1 className="text-xl font-bold text-white tracking-tight mb-2">
          Customer Account Detected
        </h1>
        <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
          You are currently signed in as <span className="text-white font-semibold">{user.name}</span> (
          <span className="font-mono text-zinc-300">{user.phone}</span>) with the role of{" "}
          <span className="text-amber-400 font-bold uppercase">{user.role}</span>.
          Customer accounts do not have permission to view or manage the administrative operations portal.
        </p>

        <div className="space-y-3">
          <Link
            href="/"
            className="block w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold uppercase tracking-wider transition shadow-lg shadow-amber-400/15"
          >
            Return to SolarShineX Website
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="block w-full py-2.5 px-4 rounded-xl bg-[#0F0F13] hover:bg-white/[0.08] text-zinc-300 text-xs font-semibold border border-white/[0.08] transition cursor-pointer"
          >
            Sign Out &amp; Switch Account
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(() =>
    MANAGE_NAV_ITEMS.some((item) => pathname.startsWith(item.href))
  );
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  // Authenticate session strictly with MySQL backend on load and on tab focus/wake
  useEffect(() => {
    let active = true;
    let lastCheckedAt = 0;

    const verifySession = (initial = false) => {
      const now = Date.now();
      if (!initial && now - lastCheckedAt < 15000) return;
      lastCheckedAt = now;

      fetch("/api/auth/me", { credentials: "include" })
        .then((r) => r.json())
        .then((data) => {
          if (!active) return;
          if (data?.authenticated && data?.user) {
            setCurrentUser(data.user);
            setSessionExpiredNotice(false);
            try {
              localStorage.setItem("ssx_user_session", JSON.stringify(data.user));
            } catch {}
          } else {
            // Strictly no fallback fake users
            setCurrentUser(null);
            if (data?.expired) setSessionExpiredNotice(true);
            try {
              localStorage.removeItem("ssx_user_session");
              localStorage.removeItem("ssx_admin_last_activity");
              window.dispatchEvent(new Event("ssx-session-cleared"));
            } catch {}
          }
        })
        .catch(() => {
          if (!active) return;
          setCurrentUser(null);
          try {
            localStorage.removeItem("ssx_user_session");
            localStorage.removeItem("ssx_admin_last_activity");
          } catch {}
        })
        .finally(() => {
          if (active && initial) setLoadingUser(false);
        });
    };

    verifySession(true);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState !== "hidden") {
        verifySession(false);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
    };
  }, []);

  const handleLogout = async (reason?: "IDLE" | "EXPIRED" | "MANUAL") => {
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
      window.dispatchEvent(new Event("ssx-session-cleared"));
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {}
    setSessionExpiredNotice(reason === "IDLE" || reason === "EXPIRED");
    setCurrentUser(null);
    setLoadingUser(false);
  };

  // Close mobile sidebar on route change, and keep Manage dropdown open on Manage sub-routes
  useEffect(() => {
    setMobileSidebarOpen(false);
    if (MANAGE_NAV_ITEMS.some((item) => pathname.startsWith(item.href))) {
      setManageOpen(true);
    }
  }, [pathname]);

  useOverlayBehavior(mobileSidebarOpen, () => setMobileSidebarOpen(false), "admin-menu");

  // 1. Loading State
  if (loadingUser) {
    return (
      <div className="min-h-screen bg-[#08080A] flex flex-col items-center justify-center text-zinc-400 p-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mb-4 text-amber-400 animate-pulse">
          <Lock className="w-6 h-6" />
        </div>
        <div className="flex items-center gap-2.5 text-xs font-semibold text-zinc-300">
          <div className="w-4 h-4 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <span>Verifying Staff Credentials &amp; Portal Security...</span>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated: Render Staff OTP Login Lockscreen
  if (!currentUser) {
    return (
      <StaffAuthLockscreen
        sessionExpiredNotice={sessionExpiredNotice}
        onLoginSuccess={(user) => {
          setSessionExpiredNotice(false);
          setCurrentUser(user);
        }}
      />
    );
  }

  // 3. Authenticated as CUSTOMER: Render Access Denied Guard
  if (currentUser.role === "CUSTOMER") {
    return (
      <CustomerAccessDenied
        user={currentUser}
        onLogout={() => void handleLogout("MANUAL")}
      />
    );
  }

  // 4. Authenticated as ADMIN or TECHNICIAN: Render Full Operations Portal
  const userRole = currentUser.role;
  const isTechnician = userRole === "TECHNICIAN";
  const visibleTopItems = TOP_NAV_ITEMS.filter((item) => item.roles.includes(userRole));
  const visibleManageItems = MANAGE_NAV_ITEMS.filter((item) => item.roles.includes(userRole));
  const visibleBottomItems = BOTTOM_NAV_ITEMS.filter((item) => item.roles.includes(userRole));
  const visibleNavItems = [...visibleTopItems, ...visibleManageItems, ...visibleBottomItems];

  const isManageRouteActive = visibleManageItems.some((item) => pathname.startsWith(item.href));

  const currentNav =
    visibleNavItems.find(
      (item) => item.href === pathname || (item.href !== "/admin" && pathname.startsWith(item.href))
    ) || visibleNavItems[0] || ALL_NAV_ITEMS[0];

  const renderNavLink = (item: NavItem, nested = false) => {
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
        className={`flex items-center justify-between ${
          nested ? "px-3 py-2 rounded-lg text-[11.5px]" : "px-3.5 py-2.5 rounded-xl text-xs"
        } font-bold transition group ${
          isActive
            ? "bg-amber-400 text-zinc-950 shadow-lg shadow-amber-400/20 font-black"
            : "text-zinc-300 hover:text-white hover:bg-white/[0.06]"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon
            className={`${nested ? "w-3.5 h-3.5" : "w-4 h-4"} shrink-0 transition ${
              isActive
                ? "text-zinc-950"
                : "text-zinc-400 group-hover:text-amber-400"
            }`}
          />
          <span className="truncate">{itemLabel}</span>
        </div>

        {itemBadge && (
          <span
            className={`text-[9px] uppercase tracking-wider px-1.5 py-0.2 rounded font-bold shrink-0 ${
              isActive
                ? "bg-[#08080A]/20 text-zinc-950"
                : isTechnician
                ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                : "bg-zinc-900 text-amber-400 border border-amber-500/20"
            }`}
          >
            {itemBadge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="relative min-h-screen bg-[#08080A] text-zinc-100 flex flex-col lg:flex-row antialiased selection:bg-amber-400 selection:text-zinc-950">
      {/* Main-platform Obsidian Atmospheric Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(circle at 55% 0%, rgba(245, 158, 11, 0.09) 0%, transparent 48%), radial-gradient(circle at 90% 25%, rgba(217, 119, 6, 0.05) 0%, transparent 38%), radial-gradient(circle at 18% 75%, rgba(16, 185, 129, 0.04) 0%, transparent 42%)",
        }}
      />

      {/* 30-Minute Inactivity Auto-Logout Security Watchdog */}
      <InactivityLogout timeoutMinutes={30} warningSeconds={60} onLogout={handleLogout} />

      {/* MOBILE HEADER (Small Screen Only) */}
      <div className="lg:hidden sticky top-0 z-50 flex items-center justify-between px-4 h-16 bg-[#0B0B0F]/95 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-2 rounded-xl bg-zinc-900 text-zinc-300 hover:text-white transition cursor-pointer"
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
            className="p-2 rounded-xl text-zinc-400 hover:text-white transition"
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
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#0B0B0E]/95 backdrop-blur-2xl border-r border-white/[0.08] flex flex-col justify-between transition-transform duration-300 ease-in-out lg:static lg:z-20 lg:translate-x-0 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Brand Block + Scrollable Navigation */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="p-5 border-b border-white/[0.08] flex items-center justify-between shrink-0">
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
          <div className="px-5 py-3 border-b border-white/[0.05] bg-[#08080A]/40 flex items-center justify-between text-[11px] text-zinc-400 shrink-0">
            <span className="font-semibold uppercase tracking-wider text-zinc-500 text-[10px]">
              Operations &amp; RBAC
            </span>
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>MySQL 3306</span>
            </div>
          </div>

          {/* Navigation Menu (Filtered by RBAC Role) */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {visibleTopItems.map((item) => renderNavLink(item))}

            {/* Grouped Manage Dropdown Section */}
            {visibleManageItems.length > 0 && (
              <div className="pt-1 pb-0.5">
                <button
                  type="button"
                  aria-expanded={manageOpen}
                  onClick={() => setManageOpen((prev) => !prev)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer group ${
                    isManageRouteActive
                      ? "bg-amber-400/10 text-amber-300 border border-amber-400/25"
                      : manageOpen
                      ? "bg-zinc-900/70 text-white border border-white/[0.09]"
                      : "text-zinc-300 hover:text-white hover:bg-white/[0.06] border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <FolderKanban
                      className={`w-4 h-4 transition ${
                        isManageRouteActive || manageOpen
                          ? "text-amber-400"
                          : "text-zinc-400 group-hover:text-amber-400"
                      }`}
                    />
                    <span>Manage</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                        isManageRouteActive
                          ? "bg-amber-400/20 text-amber-300"
                          : "bg-zinc-900 text-zinc-400"
                      }`}
                    >
                      {visibleManageItems.length}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        manageOpen ? "rotate-180 text-amber-400" : "text-zinc-400 group-hover:text-white"
                      }`}
                    />
                  </div>
                </button>

                {manageOpen && (
                  <div className="mt-1.5 ml-3 pl-2.5 border-l border-white/[0.08] space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                    {visibleManageItems.map((item) => renderNavLink(item, true))}
                  </div>
                )}
              </div>
            )}

            {visibleBottomItems.map((item) => renderNavLink(item))}
          </nav>
        </div>

        {/* Bottom User Profile & Website Link */}
        <div className="p-3 border-t border-white/[0.08] space-y-2 bg-[#08080A]/50">
          {/* Current User Card */}
          <div className="p-2.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                  isTechnician
                    ? "bg-cyan-400/10 border-cyan-400/20 text-cyan-400"
                    : "bg-amber-400/10 border-amber-400/20 text-amber-400"
                }`}
              >
                {currentUser.name ? currentUser.name.slice(0, 2).toUpperCase() : isTechnician ? "TC" : "AD"}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-zinc-400 truncate flex items-center gap-1">
                  <span>{currentUser.phone}</span>
                  <span className="text-zinc-600">•</span>
                  <span
                    className={`font-black uppercase text-[9px] px-1 rounded ${
                      isTechnician ? "text-cyan-400 bg-cyan-950/60" : "text-amber-400 bg-amber-950/60"
                    }`}
                  >
                    {currentUser.role}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout("MANUAL")}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-white/[0.08] transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Exit to Website */}
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/[0.06] transition border border-white/[0.06]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </aside>

      {/* MAIN VIEWPORT WRAPPER */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 min-h-screen">
        {/* DESKTOP TOP BAR */}
        <header className="hidden lg:flex items-center justify-between gap-4 px-8 h-20 bg-[#0A0A0D]/80 backdrop-blur-2xl border-b border-white/[0.08] sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0 whitespace-nowrap">
            <span className="text-xs text-zinc-400 font-medium shrink-0">SolarShineX Portal</span>
            {isManageRouteActive && (
              <>
                <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
                <span className="text-xs text-amber-400 font-semibold shrink-0">Manage</span>
              </>
            )}
            <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
            <h1 className="text-sm font-bold text-white flex items-center gap-2 min-w-0">
              <span className="truncate">{currentNav.label}</span>
              {currentNav.badge && (
                <span className="text-[10px] uppercase font-mono px-2 py-0.2 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20 shrink-0">
                  {currentNav.badge}
                </span>
              )}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-[11px] text-amber-400 font-mono"
              title="Staff/Admin sessions expire after 30 minutes of inactivity or 8 hours max"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>30m Idle / 8h Lock</span>
            </div>

            <div className="hidden 2xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0F0F13] border border-white/[0.08] text-[11px] text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Production MySQL Cluster</span>
            </div>

            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs text-zinc-300 hover:text-white transition font-medium border border-white/[0.12]"
            >
              <span>Live Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
            </Link>

            <div className="h-4 w-[1px] bg-zinc-900" />

            <div className="flex items-center gap-2 text-xs">
              <div
                className={`w-7 h-7 rounded-full font-bold flex items-center justify-center text-[10px] ${
                  isTechnician ? "bg-cyan-400 text-zinc-950" : "bg-amber-400 text-zinc-950"
                }`}
              >
                {currentUser.name ? currentUser.name.slice(0, 1).toUpperCase() : isTechnician ? "T" : "A"}
              </div>
              <span className="font-bold text-white">{currentUser.name}</span>
              <span
                className={`px-1.5 py-0.2 text-[9px] uppercase font-bold rounded ${
                  isTechnician
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                    : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                }`}
              >
                {isTechnician ? "STAFF / TECHNICIAN" : currentUser.role}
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
        <div className="min-h-screen bg-[#08080A] flex items-center justify-center text-zinc-400 text-xs">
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
