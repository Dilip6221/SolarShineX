import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { inferMediaResourceType } from "@/lib/timelineMedia";

const SAMPLE_GALLERY_ITEMS = [
  {
    badge: "Pure Water Wash",
    mediaUrl: "/images/hero/01-soft-water.jpg",
    publicId: null,
    resourceType: "image",
    isVisible: true,
  },
  {
    badge: "Factory & Shed",
    mediaUrl: "/images/hero/05-solarshinex.jpg",
    publicId: null,
    resourceType: "image",
    isVisible: true,
  },
  {
    badge: "Pure Water Wash",
    mediaUrl: "/images/hero/06-solarshinex.jpg",
    publicId: null,
    resourceType: "image",
    isVisible: true,
  },
  {
    badge: "Commercial AMC",
    mediaUrl: "/images/hero/04-solar-amc.jpg",
    publicId: null,
    resourceType: "image",
    isVisible: true,
  },
  {
    badge: "Yield Restored",
    mediaUrl: "/images/hero/05-solarshinex.jpg",
    publicId: null,
    resourceType: "image",
    isVisible: true,
  },
  {
    badge: "Safety Standard",
    mediaUrl: "/images/hero/07-solarshinex.jpg",
    publicId: null,
    resourceType: "image",
    isVisible: true,
  },
  {
    badge: "Field Video",
    mediaUrl: "/videos/solar-cleaning.mp4",
    publicId: null,
    resourceType: "video",
    isVisible: true,
  },
  {
    badge: "Aerial Video",
    mediaUrl: "/videos/solar-aerial.mp4",
    publicId: null,
    resourceType: "video",
    isVisible: true,
  },
];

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

export async function GET(request: Request) {
  const url = new URL(request.url);
  const includeAll = url.searchParams.get("all") === "true";

  if (includeAll) {
    const auth = await requireAuthRole(request, ["ADMIN"]);
    if (!auth.authorized) return auth.response;
  }

  try {
    const rows = await prisma.galleryItem.findMany({
      where: includeAll ? undefined : { isVisible: true },
      orderBy: [{ id: "desc" }],
    });

    return NextResponse.json({
      success: true,
      items: rows.map(serializeGalleryItem),
    });
  } catch (error) {
    console.error("GET /api/gallery error:", error);
    return NextResponse.json(
      { error: "Failed to fetch gallery items" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();

    if (body?.action === "SEED_SAMPLES") {
      const existingCount = await prisma.galleryItem.count();
      if (existingCount > 0) {
        return NextResponse.json(
          { error: "Gallery already contains items." },
          { status: 400 }
        );
      }
      await prisma.galleryItem.createMany({ data: SAMPLE_GALLERY_ITEMS });
      const rows = await prisma.galleryItem.findMany({
        orderBy: [{ id: "desc" }],
      });
      return NextResponse.json({
        success: true,
        items: rows.map(serializeGalleryItem),
      });
    }

    // Batch upload support
    if (Array.isArray(body?.items) && body.items.length > 0) {
      const created = [];
      for (const raw of body.items) {
        const mediaUrl = String(raw?.mediaUrl || "").trim();
        if (!mediaUrl) continue;

        const resourceType =
          raw?.resourceType === "video" ||
          inferMediaResourceType(mediaUrl) === "video"
            ? "video"
            : "image";

        const row = await prisma.galleryItem.create({
          data: {
            badge: String(raw?.badge || "SolarShineX").trim(),
            mediaUrl,
            publicId: raw?.publicId ? String(raw.publicId).trim() : null,
            resourceType,
            isVisible: raw?.isVisible !== false,
          },
        });
        created.push(serializeGalleryItem(row));
      }

      if (created.length === 0) {
        return NextResponse.json(
          { error: "No valid gallery items provided." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { success: true, items: created, item: created[0] },
        { status: 201 }
      );
    }

    // Single item create
    const mediaUrl = String(body?.mediaUrl || "").trim();
    if (!mediaUrl) {
      return NextResponse.json(
        { error: "Uploaded media image/video is required." },
        { status: 400 }
      );
    }

    const resourceType =
      body?.resourceType === "video" ||
      inferMediaResourceType(mediaUrl) === "video"
        ? "video"
        : "image";

    const created = await prisma.galleryItem.create({
      data: {
        badge: String(body?.badge || "SolarShineX").trim(),
        mediaUrl,
        publicId: body?.publicId ? String(body.publicId).trim() : null,
        resourceType,
        isVisible: body?.isVisible !== false,
      },
    });

    return NextResponse.json(
      { success: true, item: serializeGalleryItem(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/gallery error:", error);
    return NextResponse.json(
      { error: "Failed to save gallery item" },
      { status: 500 }
    );
  }
}
