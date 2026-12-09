import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachAuthCookies, verifyWelcomeMagicToken } from "@/lib/auth";

function getSafeRequestOrigin(request: Request): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  const proto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (host) {
    return `${proto}://${host}`;
  }
  return configured || new URL(request.url).origin;
}

/**
 * GET /api/auth/magic-login?token=...
 * Auto-authenticates first-time customers arriving from their WhatsApp Welcome CTA
 * and redirects straight to the Homepage Services & Booking section.
 */
export async function GET(request: Request) {
  const origin = getSafeRequestOrigin(request);

  try {
    const { searchParams } = new URL(request.url);
    const token = (searchParams.get("token") || "").trim();
    const openBooking = searchParams.get("book") === "1";

    const verified = verifyWelcomeMagicToken(token);
    if (!verified) {
      return NextResponse.redirect(`${origin}/?welcome=expired#services`);
    }

    const dbUser = await prisma.user.findUnique({
      where: { phone: verified.phone },
      select: { id: true, name: true, phone: true, role: true },
    });

    // Strict guard: magic links may only auto-login CUSTOMER accounts
    if (!dbUser || dbUser.id !== verified.id || dbUser.role !== "CUSTOMER") {
      return NextResponse.redirect(`${origin}/?welcome=expired#services`);
    }

    const destination = openBooking
      ? `${origin}/?welcome=1&book=1#services`
      : `${origin}/?welcome=1#services`;

    const response = NextResponse.redirect(destination);
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");

    attachAuthCookies(
      response,
      {
        id: dbUser.id,
        name: dbUser.name,
        phone: dbUser.phone,
        role: dbUser.role,
      },
      isHttps
    );

    return response;
  } catch (error) {
    console.error("Magic welcome login error:", error);
    return NextResponse.redirect(`${origin}/#services`);
  }
}
