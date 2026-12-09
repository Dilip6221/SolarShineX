import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearAuthCookies, getSessionUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const hadSessionCookie =
      /ssx_session=/.test(cookieHeader) || /ssx_staff_act=/.test(cookieHeader);

    const authUser = await getSessionUser(request);
    if (!authUser) {
      const response = NextResponse.json({
        authenticated: false,
        user: null,
        ...(hadSessionCookie ? { expired: true } : {}),
      });
      if (hadSessionCookie) {
        clearAuthCookies(response);
      }
      return response;
    }

    let address = "";
    try {
      const plant = await prisma.solarPlant.findFirst({
        where: { userId: authUser.id },
        orderBy: { createdAt: "desc" },
        select: { address: true },
      });
      address = plant?.address || "";
    } catch {}

    return NextResponse.json({
      authenticated: true,
      user: {
        id: authUser.id,
        name: authUser.name,
        phone: authUser.phone,
        email: authUser.email || null,
        address,
        role: authUser.role,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { authenticated: false, user: null, error: message },
      { status: 500 }
    );
  }
}
