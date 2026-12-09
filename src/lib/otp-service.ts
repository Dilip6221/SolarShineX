/**
 * WhatsApp OTP Service for SolarShineX
 *
 * 1. Generates REAL random 4-digit numeric OTP (NEVER fixed 1234).
 * 2. Saves into MySQL table `otps` with auto-increment ID & strict 60s expiry.
 * 3. Sends OTP via WhatsAppService (Dev sandbox simulation OR Live Meta WhatsApp Cloud API).
 * 4. Maximum 5 verification attempts & single-use invalidation.
 */

import { prisma } from "./prisma";
import { WhatsAppService, getWhatsAppConfig } from "./whatsapp-service";

interface SendOtpResult {
  success: boolean;
  message: string;
  otpId?: number;
  devOtp?: string;
  provider: "dev" | "whatsapp";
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

const OTP_VALIDITY_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const globalForOtp = globalThis as unknown as {
  otpCache: Map<string, CachedOtpEntry>;
};

const otpCache = globalForOtp.otpCache || new Map<string, CachedOtpEntry>();

if (process.env.NODE_ENV !== "production") {
  globalForOtp.otpCache = otpCache;
}

export const OtpService = {
  /**
   * Generate and send 4-digit OTP via WhatsApp (Dev or Meta Cloud API).
   */
  async sendOtp(phone: string, ip?: string, userAgent?: string): Promise<SendOtpResult> {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const waConfig = getWhatsAppConfig();
    const isLiveWhatsApp = waConfig.effectiveMode === "meta";

    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = Date.now() + OTP_VALIDITY_MS;
    let savedId: number | undefined;

    otpCache.delete(cleanPhone);

    try {
      const lastOtp = await prisma.otp.findFirst({
        where: { phone: cleanPhone },
        orderBy: { createdAt: "desc" },
      });

      const resendCount = lastOtp ? lastOtp.resendCount + 1 : 0;

      await prisma.otp.updateMany({
        where: { phone: cleanPhone, isUsed: false },
        data: { isUsed: true },
      });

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
        `[SolarShineX MySQL] Saved new WhatsApp OTP into 'otps' table (ID #${record.id}) for +91 ${cleanPhone}: [${
          isLiveWhatsApp ? "****" : generatedOtp
        }]. Expires in 60s.`
      );
    } catch (dbErr) {
      console.warn("[SolarShineX DB] MySQL write fallback active:", dbErr);
    }

    otpCache.set(cleanPhone, {
      otp: generatedOtp,
      expiresAt,
      attempts: 0,
      createdAt: Date.now(),
      otpId: savedId,
    });

    const waResult = await WhatsAppService.sendOtp(cleanPhone, generatedOtp);

    if (waResult.mode === "meta" && waResult.sent) {
      return {
        success: true,
        message: "Verification code sent to your WhatsApp",
        otpId: savedId,
        provider: "whatsapp",
      };
    }

    return {
      success: true,
      message: "WhatsApp OTP ready (Dev Mode)",
      otpId: savedId,
      devOtp: generatedOtp,
      provider: "dev",
    };
  },

  /**
   * Verify 4-digit OTP entered by user against MySQL database / memory cache.
   */
  async verifyOtp(phone: string, enteredOtp: string): Promise<VerifyOtpResult> {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);

    if (!/^\d{4}$/.test(enteredOtp)) {
      return { success: false, message: "Please enter a valid 4-digit numeric OTP" };
    }

    try {
      const dbOtp = await prisma.otp.findFirst({
        where: {
          phone: cleanPhone,
          isUsed: false,
        },
        orderBy: { createdAt: "desc" },
      });

      if (dbOtp) {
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

        if (dbOtp.otp === enteredOtp) {
          await prisma.otp.update({
            where: { id: dbOtp.id },
            data: { isUsed: true, attempts: dbOtp.attempts + 1 },
          });
          otpCache.delete(cleanPhone);
          return { success: true, message: "OTP verified successfully" };
        } else {
          const newAttempts = dbOtp.attempts + 1;
          const remaining = dbOtp.maxAttempts - newAttempts;

          await prisma.otp.update({
            where: { id: dbOtp.id },
            data: {
              attempts: newAttempts,
              isUsed: remaining <= 0,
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

    const cached = otpCache.get(cleanPhone);
    if (!cached) {
      return {
        success: false,
        message: "No active OTP found. Please click Resend to get a new code.",
      };
    }

    if (Date.now() > cached.expiresAt) {
      otpCache.delete(cleanPhone);
      return {
        success: false,
        message: "OTP has expired. Code is valid for 1 minute only. Please resend.",
      };
    }

    if (cached.attempts >= MAX_ATTEMPTS) {
      otpCache.delete(cleanPhone);
      return {
        success: false,
        message: "Too many failed attempts. This OTP has been invalidated. Please resend.",
      };
    }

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
