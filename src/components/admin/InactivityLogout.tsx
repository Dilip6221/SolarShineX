"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Clock, ShieldAlert, Lock } from "lucide-react";
import { useBodyScrollLock, useOverlayBehavior } from "@/hooks/useOverlayBehavior";

interface InactivityLogoutProps {
  timeoutMinutes?: number; // Default 30 minutes
  warningSeconds?: number; // Default 60 seconds warning before logout
  onLogout?: (reason?: "IDLE" | "EXPIRED" | "MANUAL") => void;
}

const SERVER_PING_INTERVAL_MS = 2 * 60 * 1000; // Refresh HMAC activity cookie every 2m while active

export default function InactivityLogout({
  timeoutMinutes = 30,
  warningSeconds = 60,
  onLogout,
}: InactivityLogoutProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [showWarning, setShowWarning] = useState(false);
  const [isLoggedOut, setIsLoggedOut] = useState(false);

  const lastActivityRef = useRef<number>(0);
  const lastServerPingRef = useRef<number>(Date.now());
  const loggedOutRef = useRef<boolean>(false);
  const checkingServerRef = useRef<boolean>(false);

  const timeoutMs = timeoutMinutes * 60 * 1000;
  const warningMs = warningSeconds * 1000;

  useBodyScrollLock(isLoggedOut);

  const performLogout = useCallback(
    async (reason: "IDLE" | "EXPIRED" | "MANUAL" = "IDLE") => {
      if (loggedOutRef.current) return;
      loggedOutRef.current = true;

      setIsLoggedOut(true);
      setShowWarning(false);
      setSecondsRemaining(null);

      try {
        localStorage.removeItem("ssx_user_session");
        localStorage.removeItem("ssx_admin_last_activity");
        window.dispatchEvent(new Event("ssx-session-cleared"));
      } catch {}

      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
        });
      } catch (err) {
        console.error("Auto logout API error:", err);
      }

      if (onLogout) {
        onLogout(reason);
      }
    },
    [onLogout]
  );

  const pingServerSession = useCallback(async () => {
    if (loggedOutRef.current) return false;
    try {
      const res = await fetch("/api/auth/session-ping", {
        method: "POST",
        credentials: "include",
      });
      if (res.status === 401) {
        await performLogout("EXPIRED");
        return false;
      }
      if (res.ok) {
        lastServerPingRef.current = Date.now();
        return true;
      }
    } catch {}
    return true;
  }, [performLogout]);

  const keepSessionAlive = useCallback(async () => {
    const ok = await pingServerSession();
    if (!ok) return;

    const now = Date.now();
    lastActivityRef.current = now;
    try {
      localStorage.setItem("ssx_admin_last_activity", now.toString());
    } catch {}
    setShowWarning(false);
    setSecondsRemaining(null);
  }, [pingServerSession]);

  useOverlayBehavior(
    showWarning && secondsRemaining !== null && !isLoggedOut,
    () => {
      void keepSessionAlive();
    },
    "inactivity-warning"
  );

  useEffect(() => {
    // 1. Validate persisted timestamp on mount (NEVER forgive an overnight expired timestamp)
    let initialActivity = Date.now();
    try {
      const stored = localStorage.getItem("ssx_admin_last_activity");
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed > 0) {
          const elapsed = Date.now() - parsed;
          if (elapsed >= timeoutMs) {
            void performLogout("EXPIRED");
            return;
          }
          initialActivity = parsed;
          if (elapsed >= timeoutMs - warningMs) {
            setSecondsRemaining(Math.max(0, Math.ceil((timeoutMs - elapsed) / 1000)));
            setShowWarning(true);
          }
        }
      } else {
        localStorage.setItem("ssx_admin_last_activity", initialActivity.toString());
      }
    } catch {}

    lastActivityRef.current = initialActivity;

    const getEffectiveLastActivity = () => {
      let latest = lastActivityRef.current;
      try {
        const stored = localStorage.getItem("ssx_admin_last_activity");
        if (stored) {
          const parsed = parseInt(stored, 10);
          if (!isNaN(parsed) && parsed > latest) {
            latest = parsed;
            lastActivityRef.current = parsed;
          }
        }
      } catch {}
      return latest;
    };

    const verifyStatus = async (checkServer: boolean) => {
      if (loggedOutRef.current) return;
      const latest = getEffectiveLastActivity();
      if (latest <= 0) return;

      const elapsed = Date.now() - latest;
      if (elapsed >= timeoutMs) {
        await performLogout("IDLE");
        return;
      }

      if (elapsed >= timeoutMs - warningMs) {
        setSecondsRemaining(Math.max(0, Math.ceil((timeoutMs - elapsed) / 1000)));
        setShowWarning(true);
      } else if (showWarning) {
        setShowWarning(false);
        setSecondsRemaining(null);
      }

      if (checkServer && !checkingServerRef.current) {
        checkingServerRef.current = true;
        try {
          const res = await fetch("/api/auth/me", { credentials: "include" });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data?.authenticated) {
            await performLogout("EXPIRED");
          }
        } catch {
        } finally {
          checkingServerRef.current = false;
        }
      }
    };

    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    let throttleTimer: NodeJS.Timeout | null = null;
    const handleActivity = () => {
      if (loggedOutRef.current) return;

      if (showWarning) {
        void keepSessionAlive();
        return;
      }

      if (!throttleTimer) {
        throttleTimer = setTimeout(() => {
          throttleTimer = null;
          if (loggedOutRef.current) return;

          const now = Date.now();
          // Ensure idle threshold was not silently exceeded (e.g. first mouse move on laptop wake!)
          const prev = getEffectiveLastActivity();
          if (prev > 0 && now - prev >= timeoutMs) {
            void performLogout("EXPIRED");
            return;
          }

          lastActivityRef.current = now;
          try {
            localStorage.setItem("ssx_admin_last_activity", now.toString());
          } catch {}

          if (now - lastServerPingRef.current >= SERVER_PING_INTERVAL_MS) {
            void pingServerSession();
          }
        }, 2000);
      }
    };

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    const handleWakeOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      void verifyStatus(true);
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "ssx_user_session" && !e.newValue) {
        void performLogout("EXPIRED");
      } else if (e.key === "ssx_admin_last_activity" && e.newValue) {
        const parsed = parseInt(e.newValue, 10);
        if (!isNaN(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
        }
      }
    };

    document.addEventListener("visibilitychange", handleWakeOrFocus);
    window.addEventListener("focus", handleWakeOrFocus);
    window.addEventListener("pageshow", handleWakeOrFocus);
    window.addEventListener("storage", handleStorage);

    // Heartbeat check every second (also enforces server verification if laptop slept across tick gaps)
    let lastTick = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const slept = now - lastTick > 60_000;
      lastTick = now;
      void verifyStatus(slept);
    }, 1000);

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
      document.removeEventListener("visibilitychange", handleWakeOrFocus);
      window.removeEventListener("focus", handleWakeOrFocus);
      window.removeEventListener("pageshow", handleWakeOrFocus);
      window.removeEventListener("storage", handleStorage);
      clearInterval(interval);
      if (throttleTimer) clearTimeout(throttleTimer);
    };
  }, [timeoutMs, warningMs, performLogout, keepSessionAlive, pingServerSession, showWarning]);

  // 1. Session Expired (Locked) Modal
  if (isLoggedOut) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
        <div className="bg-[#0F0F13] border border-white/[0.12] w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-black text-white tracking-tight">
              Session Timed Out
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Your staff/admin session was automatically locked after{" "}
              <strong className="text-amber-400">{timeoutMinutes} minutes of inactivity</strong> (or shift expiry) to protect SolarShineX operational and customer data.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-[11px] text-zinc-400 flex items-center justify-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>30m Idle &amp; 8h Shift Security Policy Applied</span>
          </div>

          <button
            type="button"
            onClick={() => {
              window.location.href = "/admin";
            }}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black tracking-wider uppercase transition shadow-lg shadow-amber-400/25 cursor-pointer"
          >
            Log In Again
          </button>
        </div>
      </div>
    );
  }

  // 2. 60-Second Warning Modal
  if (showWarning && secondsRemaining !== null) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200 overscroll-contain">
        <div className="bg-[#0F0F13] border border-amber-500/40 w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-[0_0_50px_rgba(245,158,11,0.3)] space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-black text-white tracking-tight">
                Inactivity Warning
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                You have been inactive. Your staff/admin session will expire in:
              </p>
            </div>
          </div>

          {/* Countdown Display */}
          <div className="py-4 px-6 rounded-2xl bg-[#08080A] border border-amber-500/20 text-center space-y-1">
            <div className="text-3xl font-mono font-black text-amber-400">
              {secondsRemaining}s
            </div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
              Remaining before automatic logout
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void performLogout("MANUAL")}
              className="flex-1 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold transition border border-white/[0.12] cursor-pointer"
            >
              Log Out Now
            </button>
            <button
              type="button"
              onClick={() => void keepSessionAlive()}
              className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black transition shadow-lg shadow-amber-400/20 cursor-pointer"
            >
              Stay Logged In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
