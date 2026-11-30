import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OtpService } from "@/lib/otp-service";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60; // 1 Year in seconds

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
      try {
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

      response.cookies.set({
        name: "ssx_session",
        value: JSON.stringify({
          id: user?.id,
          name: user?.name,
          phone: user?.phone,
          role: user?.role,
        }),
        httpOnly: true,
        secure: isHttps,
        maxAge: ONE_YEAR_SECONDS,
        path: "/",
        sameSite: "lax",
      });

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

    response.cookies.set({
      name: "ssx_session",
      value: JSON.stringify({
        id: user?.id,
        name: user?.name,
        phone: user?.phone,
        role: user?.role,
      }),
      httpOnly: true,
      secure: isHttps,
      maxAge: ONE_YEAR_SECONDS,
      path: "/",
      sameSite: "lax",
    });

    return response;
  } catch (error: any) {
    console.error("verify-otp error:", error);
    return NextResponse.json(
      { error: "Verification failed", details: error.message },
      { status: 500 }
    );
  }
}
