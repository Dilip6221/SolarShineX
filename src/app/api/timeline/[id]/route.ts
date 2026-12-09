import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import {
  parseTimelineMedia,
  serializeTimelineMedia,
  TimelineMediaItem,
} from "@/lib/timelineMedia";

function serializeMilestone(row: {
  id: number;
  year: string;
  title: string;
  description: string | null;
  mediaJson: string | null;
  displayOrder: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: row.id,
    year: row.year,
    title: row.title,
    description: row.description,
    media: parseTimelineMedia(row.mediaJson),
    displayOrder: row.displayOrder,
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
    const milestoneId = Number(id);
    if (!Number.isInteger(milestoneId) || milestoneId <= 0) {
      return NextResponse.json({ error: "Invalid milestone ID" }, { status: 400 });
    }

    const existing = await prisma.timelineMilestone.findUnique({
      where: { id: milestoneId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const updateData: {
      year?: string;
      title?: string;
      description?: string | null;
      mediaJson?: string | null;
      displayOrder?: number;
      isVisible?: boolean;
    } = {};

    if ("year" in body) {
      const year = String(body.year || "").trim();
      if (!year) {
        return NextResponse.json({ error: "Year / label cannot be empty" }, { status: 400 });
      }
      updateData.year = year;
    }

    if ("title" in body) {
      const title = String(body.title || "").trim();
      if (!title || title.length < 2) {
        return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 });
      }
      updateData.title = title;
    }

    if ("description" in body) {
      updateData.description =
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null;
    }

    if ("displayOrder" in body && Number.isFinite(Number(body.displayOrder))) {
      updateData.displayOrder = Math.round(Number(body.displayOrder));
    }

    if (typeof body?.isVisible === "boolean") {
      updateData.isVisible = body.isVisible;
    }

    let removedMedia: TimelineMediaItem[] = [];
    if (Array.isArray(body?.media)) {
      const oldItems = parseTimelineMedia(existing.mediaJson);
      const nextItems = body.media as TimelineMediaItem[];
      const nextUrls = new Set(nextItems.map((m) => (m?.url || "").trim()));
      removedMedia = oldItems.filter((old) => !nextUrls.has(old.url));
      updateData.mediaJson = serializeTimelineMedia(nextItems);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
    }

    const updated = await prisma.timelineMilestone.update({
      where: { id: milestoneId },
      data: updateData,
    });

    // Clean up removed Cloudinary assets
    for (const item of removedMedia) {
      if (item.publicId || item.url.includes("cloudinary.com")) {
        await deleteCloudinaryAsset(
          item.publicId || item.url,
          item.resourceType === "video" ? "video" : "image"
        );
      }
    }

    return NextResponse.json({
      success: true,
      milestone: serializeMilestone(updated),
    });
  } catch (error: any) {
    console.error("PATCH /api/timeline/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update milestone", details: error.message },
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
    const milestoneId = Number(id);
    if (!Number.isInteger(milestoneId) || milestoneId <= 0) {
      return NextResponse.json({ error: "Invalid milestone ID" }, { status: 400 });
    }

    const existing = await prisma.timelineMilestone.findUnique({
      where: { id: milestoneId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    const mediaItems = parseTimelineMedia(existing.mediaJson);
    for (const item of mediaItems) {
      if (item.publicId || item.url.includes("cloudinary.com")) {
        await deleteCloudinaryAsset(
          item.publicId || item.url,
          item.resourceType === "video" ? "video" : "image"
        );
      }
    }

    await prisma.timelineMilestone.delete({
      where: { id: milestoneId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/timeline/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete milestone", details: error.message },
      { status: 500 }
    );
  }
}
