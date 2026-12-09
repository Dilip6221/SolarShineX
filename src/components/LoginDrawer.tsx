"use client";

import { useState, useEffect, useRef } from "react";
import { X, CheckCircle2, RefreshCw, AlertCircle, Loader2, User, Phone, Edit2, ArrowRight } from "lucide-react";

interface LoginDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { id?: string; phone: string; name: string; role: string }) => void;
}

export default function LoginDrawer({ isOpen, onClose, onLoginSuccess }: LoginDrawerProps) {
  const [step, setStep] = useState<"phone" | "otp" | "name">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [name, setName] = useState("");
  const [signupToken, setSignupToken] = useState("");
  const [timer, setTimer] = useState(60); // 60 seconds strict countdown
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otpInputs = useRef<(HTMLInputElement | null)[]>([]);

  // Prevent background scrolling when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Close drawer on pressing 'Escape' key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Timer countdown for OTP resend (60s validity)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === "otp" && timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  // Reset state on drawer open (Clears previous mobile number and OTP)
  useEffect(() => {
    if (isOpen) {
      setStep("phone");
      setPhone(""); // Always clear previous phone
      setName("");
      setSignupToken("");
      setOtp(["", "", "", ""]);
      setTimer(60);
      setError(null);
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Step 1: Send OTP
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const clean = phone.replace(/\D/g, "");
    if (clean.length < 10) {
      setError("Please enter your complete 10-digit mobile number");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setError("Please enter a valid 10-digit Indian mobile number (starts with 6-9)");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: clean }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      if (data.devOtp) {
        console.log(`[SolarShineX] Generated 4-digit OTP: ${data.devOtp} (Saved to MySQL 'otps' table ID #${data.otpId || ""})`);
      }

      setStep("otp");
      setTimer(60); // 60s countdown
      setOtp(["", "", "", ""]);
      setTimeout(() => otpInputs.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err.message || "Failed to connect to OTP service");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP: Invalidates previous OTP and generates a fresh 60s OTP
  const handleResendOtp = async () => {
    if (timer > 0 || loading) return;
    setError(null);
    setLoading(true);
    setOtp(["", "", "", ""]); // Clear previous boxes

    try {
      const clean = phone.replace(/\D/g, "").slice(-10);
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: clean }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resend OTP");

      if (data.devOtp) {
        console.log(`[SolarShineX] Resent 4-digit OTP: ${data.devOtp} (Saved to MySQL 'otps' table ID #${data.otpId || ""})`);
      }

      setTimer(60); // Reset timer to 60s
      setTimeout(() => otpInputs.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err.message || "Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Handle 4-digit OTP box changes
  const handleOtpChange = (idx: number, val: string) => {
    const digits = val.replace(/\D/g, "");
    if (!digits) {
      const newOtp = [...otp];
      newOtp[idx] = "";
      setOtp(newOtp);
      return;
    }

    if (digits.length > 1) {
      // Multiple digits entered or pasted into a single input
      const newOtp = [...otp];
      for (let i = 0; i < digits.length && idx + i < 4; i++) {
        newOtp[idx + i] = digits[i];
      }
      setOtp(newOtp);
      const nextIdx = Math.min(idx + digits.length, 3);
      otpInputs.current[nextIdx]?.focus();

      // Auto-submit if all 4 digits are present
      const allDigits = newOtp.join("");
      if (allDigits.length === 4) {
        handleVerifyOtp(undefined, allDigits);
      }
      return;
    }

    const newOtp = [...otp];
    newOtp[idx] = digits.slice(-1);
    setOtp(newOtp);

    // Auto-advance
    if (idx < 3) {
      otpInputs.current[idx + 1]?.focus();
    }

    // Auto-submit as soon as the 4th digit is entered
    const allDigits = newOtp.join("");
    if (allDigits.length === 4) {
      handleVerifyOtp(undefined, allDigits);
    }
  };

  // Keyboard navigation across 4 OTP boxes
  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!otp[idx] && idx > 0) {
        otpInputs.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      otpInputs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < 3) {
      otpInputs.current[idx + 1]?.focus();
    }
  };

  // Copy-Paste Support across 4 OTP boxes
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const cleanDigits = pastedData.replace(/\D/g, "").slice(0, 4);

    if (cleanDigits.length > 0) {
      const newOtp = ["", "", "", ""];
      for (let i = 0; i < 4; i++) {
        newOtp[i] = cleanDigits[i] || "";
      }
      setOtp(newOtp);

      // Focus the last filled box or 4th box
      const focusIndex = Math.min(cleanDigits.length, 3);
      otpInputs.current[focusIndex]?.focus();

      // Auto-submit if 4 digits were pasted
      if (cleanDigits.length === 4) {
        handleVerifyOtp(undefined, cleanDigits);
      }
    }
  };

  // Step 2: Verify OTP (can be called manually or auto-triggered when 4 digits are entered)
  const handleVerifyOtp = async (e?: React.FormEvent, overrideOtp?: string) => {
    if (e) e.preventDefault();
    if (loading) return;
    setError(null);

    const enteredOtp = overrideOtp !== undefined ? overrideOtp : otp.join("");
    if (enteredOtp.length < 4) {
      setError("Please enter all 4 digits of the OTP");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.replace(/\D/g, ""),
          otp: enteredOtp,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP");

      if (data.isNewUser) {
        setError(null);
        setSignupToken(data.signupToken || "");
        setStep("name");
      } else if (data.user) {
        completeLogin(data.user);
      }
    } catch (err: any) {
      setError(err.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Complete profile for new user
  const handleCompleteName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.replace(/\D/g, ""),
          name: name.trim(),
          signupToken,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create account");

      if (data.user) {
        completeLogin(data.user);
      }
    } catch (err: any) {
      setError(err.message || "Could not register user");
    } finally {
      setLoading(false);
    }
  };

  // Complete Login (Dual-layer persistence: Secure Cookie + LocalStorage)
  const completeLogin = (userObj: any) => {
    try {
      localStorage.setItem("ssx_user_session", JSON.stringify(userObj));
      if (userObj?.role === "ADMIN" || userObj?.role === "TECHNICIAN") {
        localStorage.setItem("ssx_admin_last_activity", Date.now().toString());
      }
    } catch (e) {}

    onLoginSuccess(userObj);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Ultra-Luxury Frosted Backdrop with Soft Blur */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-md transition-opacity duration-300"
      />

      {/* Right-Side Ultra-Luxury Translucent Frosted Glass Drawer */}
      <div className="fixed inset-y-0 right-0 w-full sm:w-[420px] max-w-full bg-[#0A0A0D]/95 backdrop-blur-3xl text-zinc-100 shadow-[-20px_0_60px_rgba(0,0,0,0.95)] border-l border-white/[0.08] flex flex-col justify-between z-50 animate-in slide-in-from-right duration-300 overflow-hidden">
        
        {/* Subtle Ambient Liquid Orbs behind content */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent blur-[100px] pointer-events-none -z-10" />
        <div className="absolute bottom-1/4 left-0 w-72 h-72 bg-gradient-to-tr from-emerald-500/10 via-amber-500/5 to-transparent blur-[100px] pointer-events-none -z-10" />

        {/* Top Bar with Clean Close Button */}
        <div className="p-5 flex items-center">
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition"
            title="Close Drawer (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Middle Content Section */}
        <div className="px-6 sm:px-8 pb-8 flex-1 overflow-y-auto space-y-6">
          
          {/* Official SolarShineX Brand Logo (Transparent - No White Box) */}
          <div className="flex justify-center pt-2 pb-1">
            <img
              src="/solarshinexmain.png"
              alt="SolarShineX Logo"
              className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_4px_24px_rgba(245,158,11,0.22)]"
            />
          </div>

          {/* Consistent Heading on Every Step */}
          <div className="text-center pt-1 space-y-1">
            <h2 className="text-[25px] sm:text-[27px] font-black text-white tracking-normal font-sans">
              Welcome to SolarShineX!
            </h2>
            <p className="text-xs text-zinc-400 font-medium">
              {step === "phone"
                ? "Enter your mobile number to get started"
                : step === "otp"
                ? "Enter the 4-digit WhatsApp code sent to your mobile"
                : "Please enter your full name to complete your profile"}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Phone Entry */}
          {step === "phone" && (
            <form onSubmit={handleSendOtp} className="space-y-9 pt-4">
              {/* Single Underlined input with +91 and Enter Mobile Number */}
              <div className="flex items-center border-b border-zinc-700 pb-2.5 focus-within:border-white transition-colors">
                <span className="text-[17px] font-normal text-white pr-3 select-none">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  autoFocus
                  required
                  placeholder="Enter Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  className="w-full bg-transparent text-[17px] font-normal text-white placeholder-zinc-400 focus:outline-none"
                />
              </div>

              {/* Sleek Compact Luxury Obsidian Pill Button */}
              <div className="flex justify-center pt-2">
                <button
                  type="submit"
                  disabled={loading || phone.length < 10}
                  className="btn-luxury-secondary text-xs px-8 py-3 tracking-wider flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Sending Code...</span>
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4 text-amber-400" />
                      <span>Continue</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: 4-digit OTP Screen */}
          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-6 pt-2">
              {/* Phone display + edit link */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#141419]/90 border border-white/[0.08] text-xs">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-bold text-white">+91 {phone.slice(-10)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("phone")}
                  className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 text-[11px]"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Change</span>
                </button>
              </div>

              {/* 4 Separate Digit Inputs with Copy-Paste Support */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block text-center">
                  Enter 4-Digit OTP
                </label>
                <div className="flex justify-center gap-2.5 sm:gap-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputs.current[idx] = el;
                      }}
                      type="text"
                      maxLength={1}
                      inputMode="numeric"
                      value={otp[idx]}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold rounded-xl bg-[#141419] border-2 border-zinc-700 text-amber-400 focus:border-amber-400 focus:outline-none transition-colors shadow-inner"
                    />
                  ))}
                </div>
              </div>

              {/* Resend Timer & Action (No Dev Pill, No Auto-expires in 5m) */}
              <div className="flex items-center justify-between text-xs px-1 pt-1">
                {timer > 0 ? (
                  <div className="flex items-center gap-1.5 text-zinc-400 font-medium">
                    <span>Resend code in</span>
                    <span className="font-bold text-amber-400 tabular-nums">{timer}s</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading}
                    className="text-amber-400 font-bold hover:text-amber-300 hover:underline flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    <span>Resend via WhatsApp</span>
                  </button>
                )}
              </div>

              {/* Auto-verifying pulse indicator */}
              {loading && (
                <div className="flex items-center justify-center gap-2 py-1 text-xs font-bold text-amber-400 animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying 4-digit code...</span>
                </div>
              )}

              {/* Sleek Compact Luxury Obsidian Pill Button */}
              <div className="flex justify-center pt-1">
                <button
                  type="submit"
                  disabled={loading || otp.join("").length < 4}
                  className="btn-luxury-secondary text-xs px-8 py-2.5 tracking-wider flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Verify &amp; Proceed</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: First-Time User Name Collection */}
          {step === "name" && (
            <form onSubmit={handleCompleteName} className="space-y-6 pt-2">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Mobile number verified! Since this is your first time, please enter your name.</span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Your Full Name
                </label>
                <div className="flex items-center border-b border-zinc-700 pb-2 focus-within:border-white transition-colors">
                  <User className="w-5 h-5 text-zinc-500 mr-2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g. Ramesh Patel"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-[17px] font-normal text-white placeholder-zinc-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Sleek Compact Luxury Obsidian Pill Button */}
              <div className="flex justify-center pt-2">
                <button
                  type="submit"
                  disabled={loading || !name.trim()}
                  className="btn-luxury-secondary text-xs px-8 py-3 tracking-wider flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Saving Account...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Complete &amp; Enter</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
