import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OtpService } from "@/lib/otp-service";

export async function POST(request: Request) {
  try {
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

    // Extract client IP and user-agent for MySQL `otps` logging
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1";
    const userAgent = request.headers.get("user-agent") || undefined;

    // Send real random 4-digit OTP via OtpService (saves to MySQL `otps` table)
    const otpResult = await OtpService.sendOtp(cleanPhone, ip, userAgent);

    return NextResponse.json({
      success: true,
      message: otpResult.message,
      isExistingUser,
      existingName: existingUser?.name || null,
      otpId: otpResult.otpId,
      devOtp: otpResult.devOtp, // Real random 4-digit OTP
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
