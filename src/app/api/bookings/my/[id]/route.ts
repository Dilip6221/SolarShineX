import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { MAX_BOOKINGS_PER_SLOT, isSlotPastForDate, toDateKey } from "@/lib/slots";

function isBookingOwnedByUser(
  booking: { customerId: number | null; customerPhone: string },
  user: { id: number; phone: string }
): boolean {
  if (booking.customerId && booking.customerId === user.id) return true;
  const userDigits = (user.phone || "").replace(/\D/g, "").slice(-10);
  const bookingDigits = (booking.customerPhone || "").replace(/\D/g, "").slice(-10);
  return Boolean(userDigits && bookingDigits && userDigits === bookingDigits);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const bookingId = parseInt(id, 10);
    if (isNaN(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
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

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (!isBookingOwnedByUser(booking, user)) {
      return NextResponse.json(
        { error: "Access Denied: You do not own this booking", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const sanitizedBooking =
      booking.status === "COMPLETED" || booking.status === "CANCELLED"
        ? {
            ...booking,
            assignedTechnician: booking.assignedTechnician
              ? {
                  id: booking.assignedTechnician.id,
                  name: booking.assignedTechnician.name,
                  phone: null,
                }
              : null,
          }
        : booking;

    return NextResponse.json({ success: true, booking: sanitizedBooking });
  } catch (error: any) {
    console.error("GET /api/bookings/my/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load booking report", details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const bookingId = parseInt(id, 10);
    if (isNaN(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { cleaningLogs: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (!isBookingOwnedByUser(booking, user)) {
      return NextResponse.json(
        { error: "Access Denied: You do not own this booking", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, scheduledDate, scheduledTimeSlot, rating, review } = body;

    if (action === "CANCEL") {
      if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") {
        return NextResponse.json(
          {
            error:
              "This booking is already assigned or completed. Please call support to cancel.",
          },
          { status: 400 }
        );
      }

      const updated = await prisma.booking.update({
        where: { id: bookingId },
        data: { status: "CANCELLED" },
      });

      return NextResponse.json({ success: true, booking: updated });
    }

    if (action === "RESCHEDULE") {
      if (
        booking.status !== "PENDING" &&
        booking.status !== "CONFIRMED" &&
        booking.status !== "ASSIGNED"
      ) {
        return NextResponse.json(
          { error: "In-progress or completed bookings cannot be rescheduled." },
          { status: 400 }
        );
      }

      if (!scheduledDate || !scheduledTimeSlot) {
        return NextResponse.json(
          { error: "New date and time slot are required." },
          { status: 400 }
        );
      }

      const chosenDateStr = toDateKey(new Date(scheduledDate));
      if (isSlotPastForDate(chosenDateStr, scheduledTimeSlot)) {
        return NextResponse.json(
          { error: "Selected time slot has already passed. Pick an upcoming slot." },
          { status: 400 }
        );
      }

      const dayStart = new Date(`${chosenDateStr}T00:00:00.000Z`);
      const dayEnd = new Date(`${chosenDateStr}T23:59:59.999Z`);
      const existingCount = await prisma.booking.count({
        where: {
          id: { not: bookingId },
          scheduledDate: { gte: dayStart, lte: dayEnd },
          scheduledTimeSlot,
          status: { not: "CANCELLED" },
        },
      });

      if (existingCount >= MAX_BOOKINGS_PER_SLOT) {
        return NextResponse.json(
          { error: "Selected slot is already full. Please choose another slot." },
          { status: 409 }
        );
      }

      const updated = await prisma.booking.update({
        where: { id: bookingId },
        data: {
          scheduledDate: new Date(chosenDateStr),
          scheduledTimeSlot,
        },
      });

      return NextResponse.json({ success: true, booking: updated });
    }

    if (action === "RATE") {
      if (booking.status !== "COMPLETED") {
        return NextResponse.json(
          { error: "You can submit a rating once the cleaning is completed." },
          { status: 400 }
        );
      }

      const numericRating = Number(rating);
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return NextResponse.json(
          { error: "Please select a valid rating between 1 and 5 stars." },
          { status: 400 }
        );
      }

      const existingLog = booking.cleaningLogs[0];
      let updatedLog;

      if (existingLog) {
        updatedLog = await prisma.cleaningLog.update({
          where: { id: existingLog.id },
          data: {
            rating: numericRating,
            review: review ? String(review).trim() : null,
          },
        });
      } else {
        // Fallback technician link if admin marked completed directly without a technician log
        const fallbackTechId =
          booking.assignedTechnicianId ||
          (
            await prisma.user.findFirst({
              where: { role: { in: ["TECHNICIAN", "ADMIN"] } },
              select: { id: true },
            })
          )?.id ||
          user.id;

        updatedLog = await prisma.cleaningLog.create({
          data: {
            bookingId,
            technicianId: fallbackTechId,
            completedAt: new Date(),
            rating: numericRating,
            review: review ? String(review).trim() : null,
          },
        });
      }

      return NextResponse.json({ success: true, cleaningLog: updatedLog });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error: any) {
    console.error("PATCH /api/bookings/my/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update booking", details: error.message },
      { status: 500 }
    );
  }
}
