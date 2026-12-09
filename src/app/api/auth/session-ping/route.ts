import { NextResponse } from "next/server";
import {
  clearAuthCookies,
  getSessionUser,
  isStaffRole,
  signStaffActivityToken,
  STAFF_IDLE_SECONDS,
} from "@/lib/auth";

/**
 * Slides the HMAC-signed 30-minute idle cookie (`ssx_staff_act`) when an active
 * ADMIN or TECHNICIAN user interacts with the portal, up to the 8-hour shift cap.
 */
export async function POST(request: Request) {
  try {
    const authUser = await getSessionUser(request);
    if (!authUser) {
      const response = NextResponse.json(
        { ok: false, authenticated: false, error: "Session expired" },
        { status: 401 }
      );
      clearAuthCookies(response);
      return response;
    }

    const response = NextResponse.json({
      ok: true,
      authenticated: true,
      role: authUser.role,
      expiresInSeconds: isStaffRole(authUser.role) ? STAFF_IDLE_SECONDS : null,
    });

    if (isStaffRole(authUser.role)) {
      const isHttps =
        request.headers.get("x-forwarded-proto") === "https" ||
        request.url.startsWith("https://");

      response.cookies.set({
        name: "ssx_staff_act",
        value: signStaffActivityToken({ id: authUser.id, phone: authUser.phone }),
        httpOnly: true,
        secure: isHttps,
        maxAge: STAFF_IDLE_SECONDS,
        path: "/",
        sameSite: "lax",
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, authenticated: false, error: "Session check failed" },
      { status: 500 }
    );
  }
}
