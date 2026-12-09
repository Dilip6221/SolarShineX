import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export interface AuthUser {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  role: "ADMIN" | "TECHNICIAN" | "CUSTOMER";
}

interface SignedSessionPayload {
  id: number;
  name: string;
  phone: string;
  role: "ADMIN" | "TECHNICIAN" | "CUSTOMER";
  iat: number;
}

interface StaffActivityPayload {
  id: number;
  phone: string;
  ts: number;
}

interface WelcomeMagicPayload {
  id: number;
  phone: string;
  purpose: "welcome_login";
  iat: number;
  exp: number;
}

export const WELCOME_MAGIC_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export const STAFF_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity limit
export const STAFF_IDLE_SECONDS = 30 * 60;
export const STAFF_ABSOLUTE_MAX_MS = 8 * 60 * 60 * 1000; // 8-hour max shift lifetime
export const STAFF_ABSOLUTE_SECONDS = 8 * 60 * 60;
export const CUSTOMER_SESSION_SECONDS = 60 * 60 * 24 * 365;

export function isStaffRole(role?: string | null): boolean {
  return role === "ADMIN" || role === "TECHNICIAN";
}

function getSigningSecret(): string {
  const configured =
    process.env.AUTH_SECRET ||
    process.env.JWT_SECRET ||
    process.env.CRON_SECRET;

  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }

  // Deterministic per-deployment fallback derived from environment secrets
  return crypto
    .createHash("sha256")
    .update(
      `${process.env.DATABASE_URL || "ssx-local"}::${
        process.env.CLOUDINARY_API_SECRET || "ssx-media"
      }::ssx-hmac-key`
    )
    .digest("hex");
}

function signDigest(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");
}

function signPayloadToken<T extends object>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signDigest(encoded);
  return `${encoded}.${sig}`;
}

function decodeVerifiedToken<T>(rawCookieValue: string): T | null {
  if (!rawCookieValue || typeof rawCookieValue !== "string") return null;

  const decoded = (() => {
    try {
      return decodeURIComponent(rawCookieValue).trim();
    } catch {
      return rawCookieValue.trim();
    }
  })();

  const dotIndex = decoded.indexOf(".");
  if (dotIndex <= 0) return null;

  const encodedPayload = decoded.slice(0, dotIndex);
  const providedSig = decoded.slice(dotIndex + 1);
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = signDigest(encodedPayload);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function signSessionToken(user: {
  id: number;
  name: string;
  phone: string;
  role: string;
}): string {
  return signPayloadToken<SignedSessionPayload>({
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: (user.role as AuthUser["role"]) || "CUSTOMER",
    iat: Date.now(),
  });
}

export function verifySessionToken(rawCookieValue: string): SignedSessionPayload | null {
  const parsed = decodeVerifiedToken<SignedSessionPayload>(rawCookieValue);
  if (!parsed || !parsed.phone || typeof parsed.id !== "number") {
    return null;
  }
  return parsed;
}

export function signStaffActivityToken(user: {
  id: number;
  phone: string;
}): string {
  return signPayloadToken<StaffActivityPayload>({
    id: user.id,
    phone: user.phone,
    ts: Date.now(),
  });
}

export function verifyStaffActivityToken(
  rawCookieValue: string
): StaffActivityPayload | null {
  const parsed = decodeVerifiedToken<StaffActivityPayload>(rawCookieValue);
  if (
    !parsed ||
    !parsed.phone ||
    typeof parsed.id !== "number" ||
    typeof parsed.ts !== "number"
  ) {
    return null;
  }
  const now = Date.now();
  if (parsed.ts > now + 60_000 || now - parsed.ts > STAFF_IDLE_TIMEOUT_MS) {
    return null;
  }
  return parsed;
}

export function signWelcomeMagicToken(user: {
  id: number;
  phone: string;
}): string {
  const now = Date.now();
  return signPayloadToken<WelcomeMagicPayload>({
    id: user.id,
    phone: user.phone,
    purpose: "welcome_login",
    iat: now,
    exp: now + WELCOME_MAGIC_TTL_MS,
  });
}

export function verifyWelcomeMagicToken(
  rawToken: string
): WelcomeMagicPayload | null {
  const parsed = decodeVerifiedToken<WelcomeMagicPayload>(rawToken);
  if (
    !parsed ||
    parsed.purpose !== "welcome_login" ||
    !parsed.phone ||
    typeof parsed.id !== "number" ||
    typeof parsed.exp !== "number"
  ) {
    return null;
  }
  if (Date.now() > parsed.exp) {
    return null;
  }
  return parsed;
}

export function attachAuthCookies(
  response: NextResponse,
  user: { id: number; name: string; phone: string; role: string },
  isHttps: boolean
) {
  const staff = isStaffRole(user.role);

  response.cookies.set({
    name: "ssx_session",
    value: signSessionToken(user),
    httpOnly: true,
    secure: isHttps,
    maxAge: staff ? STAFF_ABSOLUTE_SECONDS : CUSTOMER_SESSION_SECONDS,
    path: "/",
    sameSite: "lax",
  });

  if (staff) {
    response.cookies.set({
      name: "ssx_staff_act",
      value: signStaffActivityToken({ id: user.id, phone: user.phone }),
      httpOnly: true,
      secure: isHttps,
      maxAge: STAFF_IDLE_SECONDS,
      path: "/",
      sameSite: "lax",
    });
  } else {
    response.cookies.set({
      name: "ssx_staff_act",
      value: "",
      maxAge: 0,
      path: "/",
    });
  }
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.set({
    name: "ssx_session",
    value: "",
    maxAge: 0,
    path: "/",
  });
  response.cookies.set({
    name: "ssx_staff_act",
    value: "",
    maxAge: 0,
    path: "/",
  });
}

/**
 * Extracts and cryptographically verifies authenticated session from request cookies.
 * Enforces strict 30-min idle expiry and 8-hour shift cap for ADMIN and TECHNICIAN roles.
 */
export async function getSessionUser(request: Request): Promise<AuthUser | null> {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const match = cookieHeader.match(/ssx_session=([^;]+)/);
    if (!match) return null;

    const sessionData = verifySessionToken(match[1]);
    if (!sessionData) return null;

    // Verify user & live role directly in MySQL DB
    try {
      const dbUser = await prisma.user.findUnique({
        where: { phone: sessionData.phone },
        select: { id: true, name: true, phone: true, email: true, role: true },
      });
      if (!dbUser) return null;

      // Enforce strict server-side expiry for ADMIN & TECHNICIAN roles
      if (isStaffRole(dbUser.role)) {
        const now = Date.now();
        if (
          typeof sessionData.iat !== "number" ||
          sessionData.iat > now + 60_000 ||
          now - sessionData.iat > STAFF_ABSOLUTE_MAX_MS
        ) {
          return null;
        }

        const actMatch = cookieHeader.match(/ssx_staff_act=([^;]+)/);
        if (!actMatch) return null;

        const actData = verifyStaffActivityToken(actMatch[1]);
        if (!actData || actData.id !== dbUser.id || actData.phone !== dbUser.phone) {
          return null;
        }
      }

      return {
        id: dbUser.id,
        name: dbUser.name,
        phone: dbUser.phone,
        email: dbUser.email,
        role: dbUser.role as "ADMIN" | "TECHNICIAN" | "CUSTOMER",
      };
    } catch (e) {
      console.warn("DB verification warning in auth helper:", e);
      return null;
    }
  } catch (error) {
    console.error("getSessionUser error:", error);
    return null;
  }
}

/**
 * Enforces role-based authorization check.
 */
export async function requireAuthRole(
  request: Request,
  allowedRoles: ("ADMIN" | "TECHNICIAN" | "CUSTOMER")[]
): Promise<{ authorized: true; user: AuthUser } | { authorized: false; response: NextResponse }> {
  const user = await getSessionUser(request);

  if (!user) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Authentication required. Please log in to proceed.", code: "AUTH_REQUIRED" },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          error: `Access Denied: Action restricted. Your role '${user.role}' does not have permission. Required: [${allowedRoles.join(
            ", "
          )}]`,
          code: "FORBIDDEN",
          currentRole: user.role,
        },
        { status: 403 }
      ),
    };
  }

  return { authorized: true, user };
}
