import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fullName, phoneNumber, address, solarPanelSize, message } = body;

    if (!fullName || !phoneNumber || !address) {
      return NextResponse.json(
        { error: "Full Name, Phone Number, and Address are required." },
        { status: 400 }
      );
    }

    const cleanPhone = phoneNumber.replace(/\D/g, "").slice(-10);
    const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : phoneNumber;
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "127.0.0.1";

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

export async function GET() {
  try {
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
