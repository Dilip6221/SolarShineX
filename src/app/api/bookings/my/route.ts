import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    // Access request url for Next.js 16 dynamic routing
    new URL(request.url);

    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Please log in to view your bookings", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    const cleanDigits = (user.phone || "").replace(/\D/g, "").slice(-10);
    const phoneVariants = cleanDigits
      ? [
          user.phone,
          `+91 ${cleanDigits}`,
          `+91${cleanDigits}`,
          cleanDigits,
        ].filter(Boolean)
      : [user.phone].filter(Boolean);

    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          { customerId: user.id },
          ...(phoneVariants.length > 0
            ? [{ customerPhone: { in: phoneVariants } }]
            : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        assignedTechnician: {
          select: { id: true, name: true, phone: true },
        },
        cleaningLogs: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    // Hide technician phone number once a booking is completed or cancelled
    const sanitizedBookings = bookings.map((b) => {
      if (b.status === "COMPLETED" || b.status === "CANCELLED") {
        return {
          ...b,
          assignedTechnician: b.assignedTechnician
            ? {
                id: b.assignedTechnician.id,
                name: b.assignedTechnician.name,
                phone: null,
              }
            : null,
        };
      }
      return b;
    });

    return NextResponse.json({ success: true, bookings: sanitizedBookings });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    console.error("GET /api/bookings/my error:", error);
    return NextResponse.json(
      { error: "Failed to fetch your bookings", details: error.message },
      { status: 500 }
    );
  }
}
