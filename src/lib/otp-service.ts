/**
 * OTP Service for SolarShineX
 * 
 * Rules:
 * 1. Generates REAL random 4-digit numeric OTP (e.g., 5821, 7493 - NEVER fixed 1234).
 * 2. Saves into MySQL table `otps` with auto-increment ID (1, 2, 3...), matching user's phpMyAdmin structure.
 * 3. Strictly valid for 1 minute (60 seconds).
 * 4. Resending increments resend_count and marks previous OTPs as used.
 * 5. Maximum 5 verification attempts.
 * 6. Single-use: marked as is_used = true upon successful verification.
 * 7. Supports MSG91 Production SMS when credentials are provided.
 */

import { prisma } from "./prisma";

interface SendOtpResult {
  success: boolean;
  message: string;
  otpId?: number;
  devOtp?: string;
  provider: "dev" | "firebase" | "msg91";
}

interface VerifyOtpResult {
  success: boolean;
  message: string;
}

interface CachedOtpEntry {
  otp: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
  otpId?: number;
}

// 60 seconds strict validity
const OTP_VALIDITY_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

// Global in-memory cache singleton as high-speed resilience fallback
const globalForOtp = globalThis as unknown as {
  otpCache: Map<string, CachedOtpEntry>;
};

const otpCache = globalForOtp.otpCache || new Map<string, CachedOtpEntry>();

if (process.env.NODE_ENV !== "production") {
  globalForOtp.otpCache = otpCache;
}

export const OtpService = {
  /**
   * Send real random 4-digit OTP to mobile number
   * Saves to MySQL `otps` table and invalidates prior codes
   */
  async sendOtp(phone: string, ip?: string, userAgent?: string): Promise<SendOtpResult> {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const provider = (process.env.OTP_PROVIDER || "dev").toLowerCase();

    // 1. Generate REAL random 4-digit OTP (e.g. 4819, 7293 - NEVER 1234)
    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = Date.now() + OTP_VALIDITY_MS;
    let savedId: number | undefined;

    // 2. Invalidate previous in-memory cache
    otpCache.delete(cleanPhone);

    // 3. Save into MySQL `otps` table
    try {
      // Find previous OTP to calculate resend count
      const lastOtp = await prisma.otp.findFirst({
        where: { phone: cleanPhone },
        orderBy: { createdAt: "desc" },
      });

      const resendCount = lastOtp ? lastOtp.resendCount + 1 : 0;

      // Mark all existing unused OTPs for this phone as used (invalidated)
      await prisma.otp.updateMany({
        where: { phone: cleanPhone, isUsed: false },
        data: { isUsed: true },
      });

      // Insert new OTP row with auto-increment ID (1, 2, 3...)
      const record = await prisma.otp.create({
        data: {
          phone: cleanPhone,
          otp: generatedOtp,
          resendCount,
          attempts: 0,
          maxAttempts: MAX_ATTEMPTS,
          isUsed: false,
          expiresAt: new Date(expiresAt),
          ip: ip || "127.0.0.1",
          userAgent: userAgent || null,
        },
      });

      savedId = record.id;
      console.log(
        `[SolarShineX MySQL] Saved new OTP into 'otps' table (ID #${record.id}) for +91 ${cleanPhone}: [${generatedOtp}]. Expires in 60s.`
      );
    } catch (dbErr) {
      console.warn("[SolarShineX DB] MySQL write fallback active:", dbErr);
    }

    // 4. Store in memory cache for high-speed fallback
    otpCache.set(cleanPhone, {
      otp: generatedOtp,
      expiresAt,
      attempts: 0,
      createdAt: Date.now(),
      otpId: savedId,
    });

    console.log(
      `[SolarShineX Auth] 4-Digit Random OTP for +91 ${cleanPhone}: [${generatedOtp}] (Strict 60s validity)`
    );

    // 5. MSG91 Production Provider
    if (provider === "msg91" && process.env.MSG91_AUTH_KEY) {
      try {
        const authKey = process.env.MSG91_AUTH_KEY;
        const templateId = process.env.MSG91_TEMPLATE_ID || "";
        const url = `https://control.msg91.com/api/v5/otp?template_id=${templateId}&mobile=91${cleanPhone}&authkey=${authKey}&otp=${generatedOtp}`;

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        const data = await res.json();
        if (data.type === "success") {
          return {
            success: true,
            message: "OTP sent successfully via MSG91 SMS",
            otpId: savedId,
            devOtp: generatedOtp,
            provider: "msg91",
          };
        } else {
          console.warn("MSG91 API error, falling back to database verification:", data);
        }
      } catch (err) {
        console.error("MSG91 Request failed:", err);
      }
    }

    // 6. Return response
    return {
      success: true,
      message: "OTP sent successfully",
      otpId: savedId,
      devOtp: generatedOtp,
      provider: provider === "firebase" ? "firebase" : "dev",
    };
  },

  /**
   * Verify the real random 4-digit OTP entered by user against MySQL database / cache
   */
  async verifyOtp(phone: string, enteredOtp: string): Promise<VerifyOtpResult> {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);

    // Basic format check
    if (!/^\d{4}$/.test(enteredOtp)) {
      return { success: false, message: "Please enter a valid 4-digit numeric OTP" };
    }

    // 1. Try verifying against MySQL `otps` table first
    try {
      const dbOtp = await prisma.otp.findFirst({
        where: {
          phone: cleanPhone,
          isUsed: false,
        },
        orderBy: { createdAt: "desc" },
      });

      if (dbOtp) {
        // Expiry check (60s)
        if (new Date() > dbOtp.expiresAt) {
          await prisma.otp.update({
            where: { id: dbOtp.id },
            data: { isUsed: true },
          });
          otpCache.delete(cleanPhone);
          return {
            success: false,
            message: "OTP has expired. Code is valid for 1 minute only. Please resend.",
          };
        }

        // Max attempts check
        if (dbOtp.attempts >= dbOtp.maxAttempts) {
          await prisma.otp.update({
            where: { id: dbOtp.id },
            data: { isUsed: true },
          });
          otpCache.delete(cleanPhone);
          return {
            success: false,
            message: "Too many failed attempts. This OTP has been invalidated. Please resend.",
          };
        }

        // Match check
        if (dbOtp.otp === enteredOtp) {
          // Success: Mark is_used = true (Single-use)
          await prisma.otp.update({
            where: { id: dbOtp.id },
            data: { isUsed: true, attempts: dbOtp.attempts + 1 },
          });
          otpCache.delete(cleanPhone);
          return { success: true, message: "OTP verified successfully" };
        } else {
          // Incorrect OTP: increment attempts
          const newAttempts = dbOtp.attempts + 1;
          const remaining = dbOtp.maxAttempts - newAttempts;

          await prisma.otp.update({
            where: { id: dbOtp.id },
            data: {
              attempts: newAttempts,
              isUsed: remaining <= 0 ? true : false,
            },
          });

          if (remaining <= 0) {
            otpCache.delete(cleanPhone);
            return {
              success: false,
              message: "Too many failed attempts. OTP has been invalidated. Please resend.",
            };
          }

          return {
            success: false,
            message: `Incorrect OTP code. ${remaining} attempt${
              remaining > 1 ? "s" : ""
            } remaining.`,
          };
        }
      }
    } catch (dbErr) {
      console.warn("[SolarShineX DB] Reading otps table fell back to memory:", dbErr);
    }

    // 2. In-memory Verification Fallback (if DB is temporarily offline)
    const cached = otpCache.get(cleanPhone);
    if (!cached) {
      return {
        success: false,
        message: "No active OTP found. Please click Resend to get a new code.",
      };
    }

    // Expiry check
    if (Date.now() > cached.expiresAt) {
      otpCache.delete(cleanPhone);
      return {
        success: false,
        message: "OTP has expired. Code is valid for 1 minute only. Please resend.",
      };
    }

    // Attempts check
    if (cached.attempts >= MAX_ATTEMPTS) {
      otpCache.delete(cleanPhone);
      return {
        success: false,
        message: "Too many failed attempts. This OTP has been invalidated. Please resend.",
      };
    }

    // Match check
    if (cached.otp === enteredOtp) {
      otpCache.delete(cleanPhone);
      return { success: true, message: "OTP verified successfully" };
    } else {
      cached.attempts += 1;
      const remaining = MAX_ATTEMPTS - cached.attempts;
      if (remaining <= 0) {
        otpCache.delete(cleanPhone);
        return {
          success: false,
          message: "Too many failed attempts. OTP has been invalidated. Please resend.",
        };
      }
      return {
        success: false,
        message: `Incorrect OTP code. ${remaining} attempt${
          remaining > 1 ? "s" : ""
        } remaining.`,
      };
    }
  },
};
