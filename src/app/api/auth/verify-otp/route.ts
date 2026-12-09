import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OtpService } from "@/lib/otp-service";
import { attachAuthCookies } from "@/lib/auth";
import { WhatsAppService } from "@/lib/whatsapp-service";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/rateLimit";

// In-memory signup token cache so phone verification is remembered when new user enters name
const globalForSignup = globalThis as unknown as {
  signupTokens: Map<string, { token: string; expiresAt: number }>;
};

const signupTokens =
  globalForSignup.signupTokens || new Map<string, { token: string; expiresAt: number }>();

if (process.env.NODE_ENV !== "production") {
  globalForSignup.signupTokens = signupTokens;
}

export async function POST(request: Request) {
  try {
    const { phone, otp, name, signupToken } = await request.json();

    if (!phone) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const formattedPhone = `+91 ${cleanPhone}`;

    // Rate limit OTP verification attempts per IP + mobile number
    const ip = getClientIp(request);
    const verifyLimit = checkRateLimit({
      key: `otp:verify:${ip}:${cleanPhone}`,
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!verifyLimit.allowed) {
      return rateLimitExceededResponse(
        "Too many verification attempts. Please wait a few minutes and try again.",
        verifyLimit.retryAfterSeconds
      );
    }

    // SCENARIO 1: First-time user profile completion (Name submitted after OTP was already verified)
    if (name && (signupToken || signupTokens.has(cleanPhone))) {
      const tokenEntry = signupTokens.get(cleanPhone);
      const isTokenValid =
        !signupToken ||
        (tokenEntry &&
          tokenEntry.token === signupToken &&
          Date.now() < tokenEntry.expiresAt);

      if (!isTokenValid) {
        return NextResponse.json(
          { error: "Verification session expired. Please verify your phone number again." },
          { status: 400 }
        );
      }

      // Consume the signup token so it cannot be reused
      signupTokens.delete(cleanPhone);

      // Create new user in DB or construct session fallback
      let user = null;
      let isBrandNewUser = false;
      try {
        const existingBefore = await prisma.user.findUnique({
          where: { phone: formattedPhone },
          select: { id: true },
        });
        isBrandNewUser = !existingBefore;

        user = await prisma.user.upsert({
          where: { phone: formattedPhone },
          update: { name: name.trim() },
          create: {
            name: name.trim(),
            phone: formattedPhone,
            role: "CUSTOMER",
          },
        });
      } catch (err) {
        console.warn("DB write warning, creating session user:", err);
        user = {
          id: 1,
          name: name.trim(),
          phone: formattedPhone,
          role: "CUSTOMER",
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }

      // Send Welcome WhatsApp message with 1-click Visit Services & Book Auto-Login CTA (ONLY FIRST TIME)
      if (isBrandNewUser && user && user.id && user.role === "CUSTOMER") {
        const proto =
          request.headers.get("x-forwarded-proto") ||
          new URL(request.url).protocol.replace(":", "");
        const host =
          request.headers.get("x-forwarded-host") || request.headers.get("host");
        const origin = host ? `${proto}://${host}` : new URL(request.url).origin;

        void WhatsAppService.sendWelcomeNewUser({
          id: user.id,
          name: user.name,
          phone: user.phone,
          origin,
        });
      }

      // 1-Year Persistent Session
      const response = NextResponse.json({
        success: true,
        isNewUser: false,
        message: "Account created successfully! Welcome to SolarShineX.",
        user: {
          id: user?.id,
          name: user?.name,
          phone: user?.phone,
          role: user?.role,
        },
      });

      const isHttps = request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https://");

      attachAuthCookies(
        response,
        {
          id: user?.id || 1,
          name: user?.name || name.trim(),
          phone: user?.phone || formattedPhone,
          role: user?.role || "CUSTOMER",
        },
        isHttps
      );

      return response;
    }

    // SCENARIO 2: Initial OTP Verification (Step 2)
    if (!otp) {
      return NextResponse.json(
        { error: "4-digit OTP is required" },
        { status: 400 }
      );
    }

    // Verify OTP using OtpService (Strict 60s, max 5 attempts, single-use)
    const verifyResult = await OtpService.verifyOtp(cleanPhone, otp);
    if (!verifyResult.success) {
      return NextResponse.json({ error: verifyResult.message }, { status: 400 });
    }

    // Check if user already exists in DB
    let user = null;
    try {
      user = await prisma.user.findUnique({
        where: { phone: formattedPhone },
      });
    } catch (err) {
      console.warn("DB find error (check if MySQL is running):", err);
    }

    // If user does NOT exist -> Issue signupToken for Step 3 Name entry
    if (!user) {
      const generatedToken =
        "st_" + Math.random().toString(36).substring(2) + Date.now().toString(36);
      signupTokens.set(cleanPhone, {
        token: generatedToken,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes to enter name
      });

      return NextResponse.json({
        success: true,
        isNewUser: true,
        signupToken: generatedToken,
        message: "OTP verified. Please enter your name to complete registration.",
      });
    }

    // Existing user -> Login directly with 1-Year session
    const response = NextResponse.json({
      success: true,
      isNewUser: false,
      message: "Login successful! Welcome back to SolarShineX.",
      user: {
        id: user?.id,
        name: user?.name,
        phone: user?.phone,
        role: user?.role,
      },
    });

    const isHttps = request.headers.get("x-forwarded-proto") === "https" || request.url.startsWith("https://");

    attachAuthCookies(
      response,
      {
        id: user?.id || 1,
        name: user?.name || "User",
        phone: user?.phone || formattedPhone,
        role: user?.role || "CUSTOMER",
      },
      isHttps
    );

    return response;
  } catch (error: any) {
    console.error("verify-otp error:", error);
    return NextResponse.json(
      { error: "Verification failed", details: error.message },
      { status: 500 }
    );
  }
}
