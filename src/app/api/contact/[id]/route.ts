import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const inquiryId = parseInt(id);

    if (isNaN(inquiryId)) {
      return NextResponse.json({ error: "Invalid inquiry ID" }, { status: 400 });
    }

    const body = await request.json();
    const { status, message } = body;

    const dataToUpdate: any = {};
    if (status) dataToUpdate.status = status;
    if (message !== undefined) dataToUpdate.message = message;

    const updated = await prisma.contactInquiry.update({
      where: { id: inquiryId },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, inquiry: updated });
  } catch (error: any) {
    console.error("PUT /api/contact/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update inquiry", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // RBAC: Only Administrators can delete customer leads
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const inquiryId = parseInt(id);

    if (isNaN(inquiryId)) {
      return NextResponse.json({ error: "Invalid inquiry ID" }, { status: 400 });
    }

    await prisma.contactInquiry.delete({
      where: { id: inquiryId },
    });

    return NextResponse.json({
      success: true,
      message: "Inquiry deleted successfully",
    });
  } catch (error: any) {
    console.error("DELETE /api/contact/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete inquiry", details: error.message },
      { status: 500 }
    );
  }
}
