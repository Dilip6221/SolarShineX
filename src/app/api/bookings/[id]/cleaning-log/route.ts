import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { parsePhotoUrls, serializePhotoUrls } from "@/lib/cleaningPhotos";
import { WhatsAppService } from "@/lib/whatsapp-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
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

    // Strict ownership enforcement: Technician can ONLY log proof for their assigned bookings
    if (
      authCheck.user.role === "TECHNICIAN" &&
      booking.assignedTechnicianId !== authCheck.user.id
    ) {
      return NextResponse.json(
        {
          error: "Access Denied: You can only record site proof for bookings assigned to you.",
          code: "FORBIDDEN",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      beforePhotos,
      afterPhotos,
      beforePhotoUrl,
      afterPhotoUrl,
      waterTdsPpm,
      panelsCleaned,
      inverterStatus,
      generationBeforeKw,
      generationAfterKw,
      remarks,
      markCompleted,
    } = body;

    const nextBeforeList = Array.isArray(beforePhotos)
      ? beforePhotos
      : parsePhotoUrls(beforePhotoUrl);
    const nextAfterList = Array.isArray(afterPhotos)
      ? afterPhotos
      : parsePhotoUrls(afterPhotoUrl);

    const existingLog = booking.cleaningLogs[0];

    // If any old images were removed before saving, delete them from Cloudinary too
    if (existingLog) {
      const oldBefore = parsePhotoUrls(existingLog.beforePhotoUrl);
      const oldAfter = parsePhotoUrls(existingLog.afterPhotoUrl);
      const removedUrls = [
        ...oldBefore.filter((u) => !nextBeforeList.includes(u)),
        ...oldAfter.filter((u) => !nextAfterList.includes(u)),
      ];
      for (const removedUrl of removedUrls) {
        if (removedUrl.includes("cloudinary.com")) {
          await deleteCloudinaryAsset(removedUrl, "image");
        }
      }
    }

    const logPayload = {
      beforePhotoUrl: serializePhotoUrls(nextBeforeList),
      afterPhotoUrl: serializePhotoUrls(nextAfterList),
      waterTdsPpm:
        waterTdsPpm !== undefined && waterTdsPpm !== "" && waterTdsPpm !== null
          ? Number(waterTdsPpm)
          : null,
      panelsCleaned:
        panelsCleaned !== undefined && panelsCleaned !== "" && panelsCleaned !== null
          ? parseInt(String(panelsCleaned), 10)
          : null,
      inverterStatus: inverterStatus || "OK",
      generationBeforeKw:
        generationBeforeKw !== undefined &&
        generationBeforeKw !== "" &&
        generationBeforeKw !== null
          ? Number(generationBeforeKw)
          : null,
      generationAfterKw:
        generationAfterKw !== undefined &&
        generationAfterKw !== "" &&
        generationAfterKw !== null
          ? Number(generationAfterKw)
          : null,
      remarks: remarks ? String(remarks).trim() : null,
      completedAt:
        markCompleted || booking.status === "COMPLETED"
          ? new Date()
          : existingLog?.completedAt || null,
    };

    const savedLog = existingLog
      ? await prisma.cleaningLog.update({
          where: { id: existingLog.id },
          data: {
            ...logPayload,
            technicianId: authCheck.user.id,
          },
        })
      : await prisma.cleaningLog.create({
          data: {
            bookingId,
            technicianId: authCheck.user.id,
            startedAt: new Date(),
            ...logPayload,
          },
        });

    if (markCompleted && booking.status !== "COMPLETED") {
      await prisma.booking.update({
        where: { id: bookingId },
        data: { status: "COMPLETED" },
      });
    }

    if (markCompleted || booking.status === "COMPLETED") {
      void WhatsAppService.notifyCleaningCompleted({
        booking,
        cleaningLog: savedLog,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Site cleaning proof & TDS report saved!",
      cleaningLog: savedLog,
    });
  } catch (error: any) {
    console.error("POST /api/bookings/[id]/cleaning-log error:", error);
    return NextResponse.json(
      { error: "Failed to save site proof", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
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

    if (
      authCheck.user.role === "TECHNICIAN" &&
      booking.assignedTechnicianId !== authCheck.user.id
    ) {
      return NextResponse.json(
        {
          error: "Access Denied: You can only delete photos for bookings assigned to you.",
          code: "FORBIDDEN",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { field, url } = body as { field?: "before" | "after"; url?: string };

    if (!url || (field !== "before" && field !== "after")) {
      return NextResponse.json(
        { error: "Photo field ('before' or 'after') and url are required" },
        { status: 400 }
      );
    }

    // 1. Delete from Cloudinary
    let cloudinaryDeleted = true;
    if (url.includes("cloudinary.com")) {
      const delRes = await deleteCloudinaryAsset(url, "image");
      cloudinaryDeleted = delRes.success;
      if (!delRes.success) {
        console.warn("Cloudinary deletion warning:", delRes.error);
      }
    }

    // 2. Remove from MySQL CleaningLog if exists
    const existingLog = booking.cleaningLogs[0];
    if (existingLog) {
      const currentUrls = parsePhotoUrls(
        field === "before" ? existingLog.beforePhotoUrl : existingLog.afterPhotoUrl
      );
      const updatedUrls = currentUrls.filter((u) => u !== url);
      const serialized = serializePhotoUrls(updatedUrls);

      await prisma.cleaningLog.update({
        where: { id: existingLog.id },
        data:
          field === "before"
            ? { beforePhotoUrl: serialized }
            : { afterPhotoUrl: serialized },
      });
    }

    return NextResponse.json({
      success: true,
      cloudinaryDeleted,
      message: "Photo removed from Cloudinary and database.",
    });
  } catch (error: any) {
    console.error("DELETE /api/bookings/[id]/cleaning-log error:", error);
    return NextResponse.json(
      { error: "Failed to remove photo", details: error.message },
      { status: 500 }
    );
  }
}
