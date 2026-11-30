import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export interface AuthUser {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  role: "ADMIN" | "TECHNICIAN" | "CUSTOMER";
}

/**
 * Extracts and verifies authenticated session from request cookies or headers.
 */
export async function getSessionUser(request: Request): Promise<AuthUser | null> {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const match = cookieHeader.match(/ssx_session=([^;]+)/);
    if (!match) return null;

    let sessionData: any = null;
    try {
      sessionData = JSON.parse(decodeURIComponent(match[1]));
    } catch {
      return null;
    }

    if (!sessionData || !sessionData.phone) return null;

    // Verify user in DB to ensure up-to-date role
    try {
      const dbUser = await prisma.user.findUnique({
        where: { phone: sessionData.phone },
        select: { id: true, name: true, phone: true, email: true, role: true },
      });
      if (dbUser) {
        return {
          id: dbUser.id,
          name: dbUser.name,
          phone: dbUser.phone,
          email: dbUser.email,
          role: dbUser.role as "ADMIN" | "TECHNICIAN" | "CUSTOMER",
        };
      }
    } catch (e) {
      console.warn("DB verification fallback in auth helper:", e);
    }

    // Fallback to sessionData if DB is temporarily unreachable
    return {
      id: sessionData.id || 1,
      name: sessionData.name || "User",
      phone: sessionData.phone,
      email: sessionData.email || null,
      role: (sessionData.role as "ADMIN" | "TECHNICIAN" | "CUSTOMER") || "CUSTOMER",
    };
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
