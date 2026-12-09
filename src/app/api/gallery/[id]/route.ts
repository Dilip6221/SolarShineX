import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { inferMediaResourceType } from "@/lib/timelineMedia";

function serializeGalleryItem(row: {
  id: number;
  badge: string;
  mediaUrl: string;
  publicId: string | null;
  resourceType: string;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: row.id,
    badge: row.badge,
    mediaUrl: row.mediaUrl,
    publicId: row.publicId,
    resourceType: row.resourceType === "video" ? "video" : "image",
    isVisible: row.isVisible,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await context.params;
    const itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ error: "Invalid gallery item ID" }, { status: 400 });
    }

    const existing = await prisma.galleryItem.findUnique({ where: { id: itemId } });
    if (!existing) {
      return NextResponse.json({ error: "Gallery item not found" }, { status: 404 });
    }

    const body = await request.json();
    const nextMediaUrl =
      body.mediaUrl !== undefined ? String(body.mediaUrl).trim() : existing.mediaUrl;

    if (body.mediaUrl !== undefined && nextMediaUrl !== existing.mediaUrl) {
      if (existing.publicId || existing.mediaUrl.includes("cloudinary.com")) {
        try {
          await deleteCloudinaryAsset(
            existing.publicId || existing.mediaUrl,
            existing.resourceType === "video" ? "video" : "image"
          );
        } catch (err) {
          console.error("Cloudinary cleanup on gallery replace error:", err);
        }
      }
    }

    const nextResourceType =
      body.resourceType !== undefined
        ? body.resourceType === "video"
          ? "video"
          : "image"
        : body.mediaUrl !== undefined
        ? inferMediaResourceType(nextMediaUrl)
        : existing.resourceType;

    const updated = await prisma.galleryItem.update({
      where: { id: itemId },
      data: {
        ...(body.badge !== undefined ? { badge: String(body.badge).trim() } : {}),
        ...(body.mediaUrl !== undefined ? { mediaUrl: nextMediaUrl } : {}),
        ...(body.publicId !== undefined
          ? { publicId: body.publicId ? String(body.publicId).trim() : null }
          : {}),
        ...(body.mediaUrl !== undefined || body.resourceType !== undefined
          ? { resourceType: nextResourceType }
          : {}),
        ...(body.isVisible !== undefined ? { isVisible: Boolean(body.isVisible) } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      item: serializeGalleryItem(updated),
    });
  } catch (error) {
    console.error("PATCH /api/gallery/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update gallery item" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await context.params;
    const itemId = Number(id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ error: "Invalid gallery item ID" }, { status: 400 });
    }

    const existing = await prisma.galleryItem.findUnique({ where: { id: itemId } });
    if (!existing) {
      return NextResponse.json({ error: "Gallery item not found" }, { status: 404 });
    }

    if (existing.publicId || existing.mediaUrl.includes("cloudinary.com")) {
      try {
        await deleteCloudinaryAsset(
          existing.publicId || existing.mediaUrl,
          existing.resourceType === "video" ? "video" : "image"
        );
      } catch (err) {
        console.error("Cloudinary cleanup on gallery delete error:", err);
      }
    }

    await prisma.galleryItem.delete({ where: { id: itemId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/gallery/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete gallery item" },
      { status: 500 }
    );
  }
}
