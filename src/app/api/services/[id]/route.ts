import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { deleteCloudinaryAssetsFromHtml, deleteCloudinaryAsset } from "@/lib/cloudinary";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const serviceId = parseInt(id);

    const service = isNaN(serviceId)
      ? await prisma.service.findUnique({ where: { slug: id } })
      : await prisma.service.findUnique({ where: { id: serviceId } });

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      service: {
        ...service,
        features: service.features ? JSON.parse(service.features) : [],
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch service", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // RBAC: Only Administrators can update services
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const serviceId = parseInt(id);

    if (isNaN(serviceId)) {
      return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
    }

    const body = await request.json();
    const {
      title,
      badge,
      shortDesc,
      description,
      icon,
      iconColor,
      bgColor,
      borderColor,
      features,
      price,
      isActive,
      order,
    } = body;

    const dataToUpdate: any = {};
    if (title !== undefined) dataToUpdate.title = title;
    if (badge !== undefined) dataToUpdate.badge = badge;
    if (shortDesc !== undefined) dataToUpdate.shortDesc = shortDesc;
    if (description !== undefined) dataToUpdate.description = description;
    if (icon !== undefined) dataToUpdate.icon = icon;
    if (iconColor !== undefined) dataToUpdate.iconColor = iconColor;
    if (bgColor !== undefined) dataToUpdate.bgColor = bgColor;
    if (borderColor !== undefined) dataToUpdate.borderColor = borderColor;
    if (features !== undefined) {
      dataToUpdate.features = Array.isArray(features)
        ? JSON.stringify(features)
        : typeof features === "string"
        ? JSON.stringify(features.split("\n").map((f: string) => f.trim()).filter(Boolean))
        : JSON.stringify([]);
    }
    if (price !== undefined) dataToUpdate.price = price ? Number(price) : null;
    if (isActive !== undefined) dataToUpdate.isActive = Boolean(isActive);
    if (order !== undefined) dataToUpdate.order = Number(order);

    const updated = await prisma.service.update({
      where: { id: serviceId },
      data: dataToUpdate,
    });

    return NextResponse.json({
      success: true,
      service: {
        ...updated,
        features: updated.features ? JSON.parse(updated.features) : [],
      },
    });
  } catch (error: any) {
    console.error("PUT /api/services/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update service", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // RBAC: Only Administrators can delete services
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const serviceId = parseInt(id);

    if (isNaN(serviceId)) {
      return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
    }

    const existing = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    // Clean up any Cloudinary images in description or icon
    if (existing.description && existing.description.includes("cloudinary.com")) {
      await deleteCloudinaryAssetsFromHtml(existing.description);
    }
    if (existing.icon && existing.icon.includes("cloudinary.com")) {
      await deleteCloudinaryAsset(existing.icon);
    }

    await prisma.service.delete({
      where: { id: serviceId },
    });

    return NextResponse.json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (error: any) {
    console.error("DELETE /api/services/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete service", details: error.message },
      { status: 500 }
    );
  }
}
