"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock, LogOut, CheckCircle2, ShieldAlert, Lock } from "lucide-react";

interface InactivityLogoutProps {
  timeoutMinutes?: number; // Default 30 minutes
  warningSeconds?: number; // Default 60 seconds warning before logout
  onLogout?: () => void;
}

export default function InactivityLogout({
  timeoutMinutes = 30,
  warningSeconds = 60,
  onLogout,
}: InactivityLogoutProps) {
  const router = useRouter();
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [showWarning, setShowWarning] = useState(false);
  const [isLoggedOut, setIsLoggedOut] = useState(false);

  const lastActivityRef = useRef<number>(0);
  const timeoutMs = timeoutMinutes * 60 * 1000;
  const warningMs = warningSeconds * 1000;

  const performLogout = useCallback(async () => {
    setIsLoggedOut(true);
    setShowWarning(false);
    try {
      localStorage.removeItem("ssx_user_session");
      localStorage.removeItem("ssx_admin_last_activity");
    } catch {}
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Auto logout API error:", err);
    }
    if (onLogout) {
      onLogout();
    }
  }, [onLogout]);

  const keepSessionAlive = useCallback(() => {
    lastActivityRef.current = Date.now();
    try {
      localStorage.setItem("ssx_admin_last_activity", Date.now().toString());
    } catch {}
    setShowWarning(false);
    setSecondsRemaining(null);
  }, []);

  useEffect(() => {
    // Initialize timestamp on client mount using stored activity or current time
    try {
      const stored = localStorage.getItem("ssx_admin_last_activity");
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && Date.now() - parsed < timeoutMs && parsed > 0) {
          lastActivityRef.current = parsed;
        } else {
          lastActivityRef.current = Date.now();
          localStorage.setItem("ssx_admin_last_activity", Date.now().toString());
        }
      } else {
        lastActivityRef.current = Date.now();
        localStorage.setItem("ssx_admin_last_activity", Date.now().toString());
      }
    } catch {
      lastActivityRef.current = Date.now();
    }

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
      // If warning modal is open, user activity immediately resets it
      if (showWarning) {
        keepSessionAlive();
        return;
      }

      // Throttle activity recording to once every 2 seconds
      if (!throttleTimer) {
        throttleTimer = setTimeout(() => {
          lastActivityRef.current = Date.now();
          try {
            localStorage.setItem("ssx_admin_last_activity", Date.now().toString());
          } catch {}
          throttleTimer = null;
        }, 2000);
      }
    };

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Check tab focus / visibility (e.g. if user switched tabs and returned after 30 minutes)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (lastActivityRef.current <= 0) return;
        const elapsed = Date.now() - lastActivityRef.current;
        if (elapsed >= timeoutMs) {
          performLogout();
        } else if (elapsed >= timeoutMs - warningMs) {
          const remaining = Math.max(0, Math.ceil((timeoutMs - elapsed) / 1000));
          setSecondsRemaining(remaining);
          setShowWarning(true);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Periodic heartbeat check every second
    const interval = setInterval(() => {
      if (lastActivityRef.current <= 0) return;
      const elapsed = Date.now() - lastActivityRef.current;

      if (elapsed >= timeoutMs) {
        performLogout();
      } else if (elapsed >= timeoutMs - warningMs) {
        const remaining = Math.max(0, Math.ceil((timeoutMs - elapsed) / 1000));
        setSecondsRemaining(remaining);
        setShowWarning(true);
      } else {
        if (showWarning) {
          setShowWarning(false);
          setSecondsRemaining(null);
        }
      }
    }, 1000);

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(interval);
      if (throttleTimer) clearTimeout(throttleTimer);
    };
  }, [timeoutMs, warningMs, performLogout, keepSessionAlive, showWarning]);

  // 1. Session Expired (Locked) Modal
  if (isLoggedOut) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
        <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-black text-white tracking-tight">
              Session Timed Out
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your administrator session was automatically locked after{" "}
              <strong className="text-amber-400">{timeoutMinutes} minutes of inactivity</strong> to protect SolarShineX operational and customer telemetry data.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>ISO 27001 Inactivity Security Policy Applied</span>
          </div>

          <button
            type="button"
            onClick={() => {
              window.location.href = "/";
            }}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black tracking-wider uppercase transition shadow-lg shadow-amber-400/25"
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
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 border border-amber-500/40 w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-[0_0_50px_rgba(245,158,11,0.3)] space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-black text-white tracking-tight">
                Inactivity Warning
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                You have been inactive. Your admin session will expire in:
              </p>
            </div>
          </div>

          {/* Countdown Display */}
          <div className="py-4 px-6 rounded-2xl bg-slate-950 border border-amber-500/20 text-center space-y-1">
            <div className="text-3xl font-mono font-black text-amber-400">
              {secondsRemaining}s
            </div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
              Remaining before automatic logout
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={performLogout}
              className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition border border-slate-700"
            >
              Log Out Now
            </button>
            <button
              type="button"
              onClick={keepSessionAlive}
              className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition shadow-lg shadow-amber-400/20"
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
