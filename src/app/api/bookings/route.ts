import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireAuthRole } from "@/lib/auth";
import { WhatsAppService } from "@/lib/whatsapp-service";
import {
  MAX_BOOKINGS_PER_SLOT,
  getIstNowParts,
  isSlotPastForDate,
  toDateKey,
} from "@/lib/slots";
import { validateServiceArea } from "@/lib/serviceAreas";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      serviceAddress,
      serviceLatitude,
      serviceLongitude,
      plantCapacityKw,
      serviceType,
      scheduledDate,
      scheduledTimeSlot,
      estimatedPrice,
      servicePincode,
      notes,
    } = body;

    if (!customerName || !customerPhone || !serviceAddress || !plantCapacityKw) {
      return NextResponse.json(
        { error: "Missing required fields (Name, Phone, Address, Capacity)" },
        { status: 400 }
      );
    }

    const areaCheck = await validateServiceArea(String(serviceAddress), servicePincode);
    if (!areaCheck.allowed) {
      return NextResponse.json(
        { error: areaCheck.message, code: "SERVICE_AREA_NOT_SUPPORTED", pincode: areaCheck.pincode },
        { status: 422 }
      );
    }

    const chosenDateStr = scheduledDate
      ? toDateKey(new Date(scheduledDate))
      : getIstNowParts().dateStr;
    const chosenSlot = scheduledTimeSlot || "Morning (07:00 AM - 11:00 AM)";

    // Strict past-slot & capacity cutoff check
    if (isSlotPastForDate(chosenDateStr, chosenSlot)) {
      return NextResponse.json(
        {
          error:
            "This time slot has already passed for today. Please choose an upcoming time slot or tomorrow's date.",
        },
        { status: 400 }
      );
    }

    const dayStart = new Date(`${chosenDateStr}T00:00:00.000Z`);
    const dayEnd = new Date(`${chosenDateStr}T23:59:59.999Z`);
    const existingCount = await prisma.booking.count({
      where: {
        scheduledDate: { gte: dayStart, lte: dayEnd },
        scheduledTimeSlot: chosenSlot,
        status: { not: "CANCELLED" },
      },
    });

    if (existingCount >= MAX_BOOKINGS_PER_SLOT) {
      return NextResponse.json(
        {
          error:
            "Selected time slot is fully booked. Please select another slot or date.",
        },
        { status: 409 }
      );
    }

    // Generate unique human-readable booking number
    const timestamp = Date.now().toString().slice(-4);
    const randSuffix = Math.floor(10 + Math.random() * 90);
    const bookingNumber = `SSX-${new Date().getFullYear()}-${timestamp}${randSuffix}`;

    // Link booking to authenticated customer if available
    const sessionUser = await getSessionUser(request);
    let customerId: number | null = sessionUser?.id ?? null;
    if (!customerId) {
      const cleanDigits = String(customerPhone).replace(/\D/g, "").slice(-10);
      if (cleanDigits.length === 10) {
        const matchedUser = await prisma.user.findFirst({
          where: {
            OR: [
              { phone: String(customerPhone).trim() },
              { phone: `+91 ${cleanDigits}` },
              { phone: `+91${cleanDigits}` },
              { phone: cleanDigits },
            ],
          },
          select: { id: true },
        });
        if (matchedUser) customerId = matchedUser.id;
      }
    }

    const requestedPrice = Number(estimatedPrice);
    const normalizedCapacity = Math.max(1, parseFloat(plantCapacityKw) || 5);
    const normalizedServiceType = serviceType ? String(serviceType).trim() : "ONE_TIME_CLEANING";

    // Guard against client price tampering: floor at matched DB service price or sensible minimum ₹299
    let safeEstimatedPrice =
      Number.isFinite(requestedPrice) && requestedPrice >= 299 ? requestedPrice : 999;

    const matchedService = await prisma.service.findFirst({
      where: { title: normalizedServiceType, isActive: true },
      select: { price: true },
    });
    if (matchedService?.price && safeEstimatedPrice < matchedService.price) {
      safeEstimatedPrice = matchedService.price;
    }

    const savedBooking = await prisma.booking.create({
      data: {
        bookingNumber,
        customerId,
        customerName: String(customerName).trim(),
        customerPhone: String(customerPhone).trim(),
        customerEmail: customerEmail ? String(customerEmail).trim() : null,
        serviceAddress: String(serviceAddress).trim(),
        serviceLatitude:
          typeof serviceLatitude === "number" && Number.isFinite(serviceLatitude)
            ? serviceLatitude
            : null,
        serviceLongitude:
          typeof serviceLongitude === "number" && Number.isFinite(serviceLongitude)
            ? serviceLongitude
            : null,
        plantCapacityKw: normalizedCapacity,
        serviceType: normalizedServiceType,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
        scheduledTimeSlot: scheduledTimeSlot || "Morning (07:00 AM - 11:00 AM)",
        estimatedPrice: safeEstimatedPrice,
        notes: notes || null,
        status: "PENDING",
        paymentStatus: "PENDING",
      },
    });

    // Fire-and-forget WhatsApp booking confirmation (Dev preview or Meta Cloud API)
    void WhatsAppService.notifyBookingCreated(savedBooking);

    return NextResponse.json(
      {
        success: true,
        message: "Booking received successfully!",
        booking: savedBooking,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Booking API Error:", error);
    return NextResponse.json(
      { error: "Failed to save booking. Please try again.", details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    // RBAC: Only ADMIN and TECHNICIAN can view booking dispatch lists
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const isTechnician = authCheck.user.role === "TECHNICIAN";

    const bookings = await prisma.booking.findMany({
      // Strict isolation: Technician sees ONLY bookings explicitly assigned to them
      where: isTechnician
        ? { assignedTechnicianId: authCheck.user.id }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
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
    return NextResponse.json({ success: true, bookings });
  } catch (error: any) {
    console.error("GET /api/bookings error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch bookings", bookings: [] },
      { status: 500 }
    );
  }
}
