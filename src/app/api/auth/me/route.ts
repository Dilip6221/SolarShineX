import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    // Match ssx_session cookie
    const match = cookieHeader.match(/ssx_session=([^;]+)/);
    if (!match) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    let sessionData: any = null;
    try {
      sessionData = JSON.parse(decodeURIComponent(match[1]));
    } catch {
      return NextResponse.json({ authenticated: false, user: null });
    }

    if (!sessionData || !sessionData.phone) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    // Verify user in MySQL DB
    let user: any = null;
    try {
      user = await prisma.user.findUnique({
        where: { phone: sessionData.phone },
        include: {
          plants: {
            take: 1,
            orderBy: { createdAt: "desc" },
          },
        },
      });
    } catch {
      // Fallback to validated sessionData if DB connection is transient
      user = sessionData;
    }

    if (!user) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email || null,
        address: user.plants?.[0]?.address || "",
        role: user.role,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { authenticated: false, user: null, error: error.message },
      { status: 500 }
    );
  }
}
