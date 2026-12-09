import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OtpService } from "@/lib/otp-service";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/rateLimit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);

    // Rate limit per IP to guard against automated OTP flooding
    const ipLimit = checkRateLimit({
      key: `otp:send:ip:${ip}`,
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return rateLimitExceededResponse(
        "Too many verification requests from this network. Please try again later.",
        ipLimit.retryAfterSeconds
      );
    }

    const { phone } = await request.json();

    if (!phone) {
      return NextResponse.json({ error: "Mobile number is required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);

    // Validate 10-digit Indian Mobile Number (Starts with 6, 7, 8, or 9)
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number" },
        { status: 400 }
      );
    }

    // Rate limit per mobile number (max 5 OTPs in 5 minutes)
    const phoneLimit = checkRateLimit({
      key: `otp:send:phone:${cleanPhone}`,
      limit: 5,
      windowMs: 5 * 60 * 1000,
    });
    if (!phoneLimit.allowed) {
      return rateLimitExceededResponse(
        "Too many OTP attempts for this mobile number. Please wait before requesting a new code.",
        phoneLimit.retryAfterSeconds
      );
    }

    const formattedPhone = `+91 ${cleanPhone}`;

    // Check if user already exists in database
    let isExistingUser = false;
    let existingUser = null;

    try {
      existingUser = await prisma.user.findUnique({
        where: { phone: formattedPhone },
      });
      isExistingUser = !!existingUser;
    } catch (dbErr) {
      console.warn("DB check warning (check if MySQL is running):", dbErr);
    }

    // Extract user-agent for MySQL `otps` logging (reuse `ip` already extracted above)
    const userAgent = request.headers.get("user-agent") || undefined;

    // Send real random 4-digit OTP via OtpService (saves to MySQL `otps` table)
    const otpResult = await OtpService.sendOtp(cleanPhone, ip, userAgent);

    return NextResponse.json({
      success: true,
      message: otpResult.message,
      isExistingUser,
      existingName: existingUser?.name || null,
      otpId: otpResult.otpId,
      ...(otpResult.provider === "dev" && otpResult.devOtp
        ? { devOtp: otpResult.devOtp }
        : {}),
      provider: otpResult.provider,
    });
  } catch (error: any) {
    console.error("send-otp error:", error);
    return NextResponse.json(
      { error: "Failed to send OTP", details: error.message },
      { status: 500 }
    );
  }
}
