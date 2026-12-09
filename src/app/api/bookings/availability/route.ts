import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { MAX_BOOKINGS_PER_SLOT, getIstNowParts, toDateKey } from "@/lib/slots";

export async function GET(request: Request) {
  try {
    // Access request.url so Next.js 16 treats this route handler as dynamically rendered
    new URL(request.url);

    const istToday = getIstNowParts();
    const startDate = new Date(`${istToday.dateStr}T00:00:00.000Z`);
    const endDate = new Date(startDate.getTime() + 21 * 24 * 60 * 60 * 1000);

    const activeBookings = await prisma.booking.findMany({
      where: {
        scheduledDate: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          not: "CANCELLED",
        },
      },
      select: {
        scheduledDate: true,
        scheduledTimeSlot: true,
      },
    });

    const slotCounts: Record<string, Record<string, number>> = {};

    for (const b of activeBookings) {
      if (!b.scheduledDate || !b.scheduledTimeSlot) continue;
      const dateKey = toDateKey(b.scheduledDate);
      if (!slotCounts[dateKey]) slotCounts[dateKey] = {};
      slotCounts[dateKey][b.scheduledTimeSlot] =
        (slotCounts[dateKey][b.scheduledTimeSlot] || 0) + 1;
    }

    return NextResponse.json({
      success: true,
      maxPerSlot: MAX_BOOKINGS_PER_SLOT,
      todayIst: istToday.dateStr,
      currentHourIst: istToday.hour,
      slotCounts,
    });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    console.error("GET /api/bookings/availability error:", error);
    return NextResponse.json(
      { success: false, maxPerSlot: MAX_BOOKINGS_PER_SLOT, slotCounts: {} },
      { status: 500 }
    );
  }
}
