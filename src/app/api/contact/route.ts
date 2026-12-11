import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { WhatsAppService } from "@/lib/whatsapp-service";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/rateLimit";
import { validateServiceArea } from "@/lib/serviceAreas";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);

    // Rate limit per IP to guard against inquiry spam
    const ipLimit = checkRateLimit({
      key: `contact:ip:${ip}`,
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return rateLimitExceededResponse(
        "Too many inquiries submitted. Please wait a few minutes or contact us via WhatsApp.",
        ipLimit.retryAfterSeconds
      );
    }

    const body = await request.json();
    const { fullName, phoneNumber, address, solarPanelSize, pincode, message } = body;

    if (!fullName || !phoneNumber || !address) {
      return NextResponse.json(
        { error: "Full Name, Phone Number, and Address are required." },
        { status: 400 }
      );
    }

    const areaCheck = await validateServiceArea(String(address), pincode);
    if (!areaCheck.allowed) {
      return NextResponse.json(
        { error: areaCheck.message, code: "SERVICE_AREA_NOT_SUPPORTED", pincode: areaCheck.pincode },
        { status: 422 }
      );
    }

    const cleanPhone = String(phoneNumber).replace(/\D/g, "").slice(-10);
    if (cleanPhone.length === 10) {
      const phoneLimit = checkRateLimit({
        key: `contact:phone:${cleanPhone}`,
        limit: 3,
        windowMs: 15 * 60 * 1000,
      });
      if (!phoneLimit.allowed) {
        return rateLimitExceededResponse(
          "An inquiry for this mobile number was recently received. Our team will contact you shortly.",
          phoneLimit.retryAfterSeconds
        );
      }
    }

    const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : String(phoneNumber).trim();

    let inquiryId = null;

    try {
      // Try with Prisma model if available
      const record = await (prisma as any).contactInquiry.create({
        data: {
          fullName: fullName.trim(),
          phoneNumber: formattedPhone,
          address: address.trim(),
          solarPanelSize: solarPanelSize || "Not specified",
          message: message ? message.trim() : null,
          status: "PENDING",
          ip,
        },
      });
      inquiryId = record.id;
    } catch (prismaErr) {
      // Direct raw MySQL write fallback
      await prisma.$executeRawUnsafe(
        `INSERT INTO contact_inquiries (full_name, phone_number, address, solar_panel_size, message, status, ip, created_at)
         VALUES (?, ?, ?, ?, ?, 'PENDING', ?, NOW())`,
        fullName.trim(),
        formattedPhone,
        address.trim(),
        solarPanelSize || "Not specified",
        message ? message.trim() : null,
        ip
      );
    }

    void WhatsAppService.notifyInquiryCreated({
      fullName: fullName.trim(),
      phoneNumber: formattedPhone,
      address: address.trim(),
      solarPanelSize: solarPanelSize || "Not specified",
    });

    return NextResponse.json({
      success: true,
      message: "Your inquiry has been registered successfully. Our engineer will reach out shortly.",
      inquiryId,
    });
  } catch (error: any) {
    console.error("Error saving contact inquiry:", error);
    return NextResponse.json(
      { error: "Failed to submit inquiry. Please try again or WhatsApp us directly.", details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    // RBAC: Protect customer PII — only ADMIN & TECHNICIAN can view leads
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    let rawInquiries: any[] = [];
    try {
      rawInquiries = await (prisma as any).contactInquiry.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      });
    } catch {
      rawInquiries = await prisma.$queryRawUnsafe(
        `SELECT id, full_name, phone_number, address, solar_panel_size, message, status, created_at FROM contact_inquiries ORDER BY created_at DESC LIMIT 50`
      );
    }

    // Normalize keys across Prisma model & raw MySQL query
    const inquiries = rawInquiries.map((inq: any) => ({
      id: inq.id,
      fullName: inq.fullName || inq.full_name || "Anonymous",
      phoneNumber: inq.phoneNumber || inq.phone_number || "",
      address: inq.address || "",
      solarPanelSize: inq.solarPanelSize || inq.solar_panel_size || "Not specified",
      message: inq.message || "",
      status: inq.status || "PENDING",
      createdAt: inq.createdAt || inq.created_at || new Date().toISOString(),
    }));

    return NextResponse.json({ success: true, inquiries });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
