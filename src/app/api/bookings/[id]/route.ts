import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { parsePhotoUrls } from "@/lib/cleaningPhotos";
import { WhatsAppService } from "@/lib/whatsapp-service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const bookingId = parseInt(id);

    const booking = isNaN(bookingId)
      ? await prisma.booking.findUnique({
          where: { bookingNumber: id },
          include: {
            assignedTechnician: true,
            cleaningLogs: true,
          },
        })
      : await prisma.booking.findUnique({
          where: { id: bookingId },
          include: {
            assignedTechnician: true,
            cleaningLogs: true,
          },
        });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Strict isolation: Technician can only view bookings assigned to them
    if (
      authCheck.user.role === "TECHNICIAN" &&
      booking.assignedTechnicianId !== authCheck.user.id
    ) {
      return NextResponse.json(
        {
          error: "Access Denied: You can only view bookings assigned directly to you.",
          code: "FORBIDDEN",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, booking });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch booking", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // RBAC: Requires TECHNICIAN or ADMIN
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const bookingId = parseInt(id);

    if (isNaN(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const body = await request.json();
    const {
      status,
      paymentStatus,
      assignedTechnicianId,
      scheduledDate,
      scheduledTimeSlot,
      notes,
      estimatedPrice,
    } = body;

    const isTechnician = authCheck.user.role === "TECHNICIAN";

    const existingBeforeUpdate = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: { assignedTechnicianId: true, status: true },
    });
    if (!existingBeforeUpdate) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Strict ownership & completion lock enforcement for TECHNICIAN
    if (isTechnician) {
      if (existingBeforeUpdate.assignedTechnicianId !== authCheck.user.id) {
        return NextResponse.json(
          {
            error: "Access Denied: You can only update bookings assigned directly to you.",
            code: "FORBIDDEN",
          },
          { status: 403 }
        );
      }

      if (existingBeforeUpdate.status === "COMPLETED" && status && status !== "COMPLETED") {
        return NextResponse.json(
          {
            error:
              "Access Denied: Completed bookings are locked. Only administrators can change the status of a completed job.",
            code: "FORBIDDEN",
          },
          { status: 403 }
        );
      }
    }

    const dataToUpdate: any = {};

    // Technicians can update site status and technician notes
    if (status) dataToUpdate.status = status;
    if (notes !== undefined) dataToUpdate.notes = notes;

    // Only Administrators can modify financial billing, payment status, technician assignment, and reschedule
    if (!isTechnician) {
      if (paymentStatus) dataToUpdate.paymentStatus = paymentStatus;
      if (assignedTechnicianId !== undefined) {
        dataToUpdate.assignedTechnicianId = assignedTechnicianId
          ? Number(assignedTechnicianId)
          : null;
      }
      if (scheduledDate) dataToUpdate.scheduledDate = new Date(scheduledDate);
      if (scheduledTimeSlot) dataToUpdate.scheduledTimeSlot = scheduledTimeSlot;
      if (estimatedPrice !== undefined) dataToUpdate.estimatedPrice = Number(estimatedPrice);
    }

    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: dataToUpdate,
      include: {
        assignedTechnician: true,
      },
    });

    void WhatsAppService.notifyBookingUpdated({
      booking: updated,
      prevStatus: existingBeforeUpdate.status,
      prevTechId: existingBeforeUpdate.assignedTechnicianId,
    });

    return NextResponse.json({ success: true, booking: updated });
  } catch (error: any) {
    console.error("PUT /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update booking", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // RBAC: Only Administrators can delete booking records
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const bookingId = parseInt(id);

    if (isNaN(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const existing = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { cleaningLogs: true },
    });

    if (existing?.cleaningLogs?.length) {
      for (const log of existing.cleaningLogs) {
        const urls = [
          ...parsePhotoUrls(log.beforePhotoUrl),
          ...parsePhotoUrls(log.afterPhotoUrl),
        ];
        for (const url of urls) {
          if (url.includes("cloudinary.com")) {
            await deleteCloudinaryAsset(url, "image");
          }
        }
      }
    }

    await prisma.booking.delete({
      where: { id: bookingId },
    });

    return NextResponse.json({
      success: true,
      message: "Booking deleted successfully",
    });
  } catch (error: any) {
    console.error("DELETE /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete booking", details: error.message },
      { status: 500 }
    );
  }
}
