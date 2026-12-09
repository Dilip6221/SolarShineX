import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import {
  deleteCloudinaryAssetsFromHtml,
  deleteCloudinaryAsset,
} from "@/lib/cloudinary";
import {
  extractCloudinaryUrlsFromService,
  serializeServiceRecord,
} from "@/lib/serviceContent";

function serializeJsonList(val: unknown): string {
  if (Array.isArray(val)) return JSON.stringify(val);
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed.startsWith("[")) {
      try {
        JSON.parse(trimmed);
        return trimmed;
      } catch {}
    }
    return JSON.stringify(
      trimmed
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean)
    );
  }
  return JSON.stringify([]);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const isNumeric = /^\d+$/.test(id);

    const service = isNumeric
      ? await prisma.service.findUnique({ where: { id: Number(id) } })
      : await prisma.service.findUnique({ where: { slug: id } });

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const otherActive = await prisma.service.findMany({
      where: { isActive: true, NOT: { id: service.id } },
      orderBy: [{ order: "asc" }, { id: "asc" }],
      take: 4,
    });

    return NextResponse.json({
      success: true,
      service: serializeServiceRecord(service),
      relatedServices: otherActive.map(serializeServiceRecord),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Failed to fetch service", details: message },
      { status: 500 }
    );
  }
}

async function handleUpdateService(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const serviceId = Number(id);
    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
    }

    const existing = await prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const body = await request.json();

    const nextSectionsJson =
      body.interactiveSections !== undefined
        ? JSON.stringify(
            Array.isArray(body.interactiveSections) ? body.interactiveSections : []
          )
        : existing.sectionsJson;

    const nextBeforeAfterJson =
      body.beforeAfterItems !== undefined
        ? JSON.stringify(
            Array.isArray(body.beforeAfterItems) ? body.beforeAfterItems : []
          )
        : existing.beforeAfterJson;

    const nextCoverUrl =
      body.coverImageUrl !== undefined
        ? body.coverImageUrl
          ? String(body.coverImageUrl).trim()
          : null
        : existing.coverImageUrl;

    const nextHeroVideoUrl =
      body.heroVideoUrl !== undefined
        ? body.heroVideoUrl
          ? String(body.heroVideoUrl).trim()
          : null
        : existing.heroVideoUrl;

    // Clean up any Cloudinary images/videos removed in this edit
    const oldMedia = extractCloudinaryUrlsFromService(existing);
    const newMedia = extractCloudinaryUrlsFromService({
      icon: body.icon !== undefined ? body.icon : existing.icon,
      description:
        body.description !== undefined ? body.description : existing.description,
      coverImageUrl: nextCoverUrl,
      heroVideoUrl: nextHeroVideoUrl,
      sectionsJson: nextSectionsJson,
      beforeAfterJson: nextBeforeAfterJson,
    });
    const newSet = new Set(newMedia.map((m) => m.url));
    for (const oldItem of oldMedia) {
      if (!newSet.has(oldItem.url)) {
        try {
          await deleteCloudinaryAsset(oldItem.url, oldItem.resourceType);
        } catch (err) {
          console.error("Cloudinary cleanup during service update error:", err);
        }
      }
    }

    const dataToUpdate: Record<string, unknown> = {};
    if (body.title !== undefined) dataToUpdate.title = String(body.title).trim();
    if (body.slug !== undefined && String(body.slug).trim()) {
      const cleanSlug = String(body.slug)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (cleanSlug && cleanSlug !== existing.slug) {
        const collision = await prisma.service.findUnique({
          where: { slug: cleanSlug },
        });
        if (!collision || collision.id === serviceId) {
          dataToUpdate.slug = cleanSlug;
        }
      }
    }
    if (body.badge !== undefined)
      dataToUpdate.badge = body.badge ? String(body.badge).trim() : null;
    if (body.tagline !== undefined)
      dataToUpdate.tagline = body.tagline ? String(body.tagline).trim() : null;
    if (body.shortDesc !== undefined)
      dataToUpdate.shortDesc = body.shortDesc ? String(body.shortDesc).trim() : null;
    if (body.description !== undefined)
      dataToUpdate.description = String(body.description).trim();
    if (body.duration !== undefined)
      dataToUpdate.duration = body.duration ? String(body.duration).trim() : null;
    if (body.isFeatured !== undefined)
      dataToUpdate.isFeatured = Boolean(body.isFeatured);
    if (body.coverImageUrl !== undefined) dataToUpdate.coverImageUrl = nextCoverUrl;
    if (body.coverImagePublicId !== undefined)
      dataToUpdate.coverImagePublicId = body.coverImagePublicId
        ? String(body.coverImagePublicId).trim()
        : null;
    if (body.heroTitle !== undefined)
      dataToUpdate.heroTitle = body.heroTitle ? String(body.heroTitle).trim() : null;
    if (body.heroSubtitle !== undefined)
      dataToUpdate.heroSubtitle = body.heroSubtitle
        ? String(body.heroSubtitle).trim()
        : null;
    if (body.heroVideoUrl !== undefined) dataToUpdate.heroVideoUrl = nextHeroVideoUrl;
    if (body.heroVideoPublicId !== undefined)
      dataToUpdate.heroVideoPublicId = body.heroVideoPublicId
        ? String(body.heroVideoPublicId).trim()
        : null;
    if (body.warrantyText !== undefined)
      dataToUpdate.warrantyText = body.warrantyText
        ? String(body.warrantyText).trim()
        : null;
    if (body.icon !== undefined) dataToUpdate.icon = body.icon;
    if (body.iconColor !== undefined) dataToUpdate.iconColor = body.iconColor;
    if (body.bgColor !== undefined) dataToUpdate.bgColor = body.bgColor;
    if (body.borderColor !== undefined) dataToUpdate.borderColor = body.borderColor;
    if (body.features !== undefined)
      dataToUpdate.features = serializeJsonList(body.features);
    if (body.procedures !== undefined)
      dataToUpdate.proceduresJson = serializeJsonList(body.procedures);
    if (body.benefits !== undefined)
      dataToUpdate.benefitsJson = serializeJsonList(body.benefits);
    if (body.interactiveSections !== undefined)
      dataToUpdate.sectionsJson = nextSectionsJson;
    if (body.beforeAfterItems !== undefined)
      dataToUpdate.beforeAfterJson = nextBeforeAfterJson;
    if (body.packages !== undefined)
      dataToUpdate.packagesJson = JSON.stringify(
        Array.isArray(body.packages) ? body.packages : []
      );
    if (body.faqs !== undefined)
      dataToUpdate.faqsJson = JSON.stringify(
        Array.isArray(body.faqs) ? body.faqs : []
      );
    if (body.price !== undefined)
      dataToUpdate.price = body.price ? Number(body.price) : null;
    if (body.isActive !== undefined) dataToUpdate.isActive = Boolean(body.isActive);
    if (body.order !== undefined) dataToUpdate.order = Number(body.order);

    const updated = await prisma.service.update({
      where: { id: serviceId },
      data: dataToUpdate,
    });

    return NextResponse.json({
      success: true,
      service: serializeServiceRecord(updated),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("PUT /api/services/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update service", details: message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateService(request, context);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateService(request, context);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const { id } = await params;
    const serviceId = Number(id);
    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
    }

    const existing = await prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    if (existing.description && existing.description.includes("cloudinary.com")) {
      await deleteCloudinaryAssetsFromHtml(existing.description);
    }
    const assets = extractCloudinaryUrlsFromService(existing);
    for (const asset of assets) {
      try {
        await deleteCloudinaryAsset(asset.url, asset.resourceType);
      } catch (err) {
        console.error("Cloudinary cleanup on service delete error:", err);
      }
    }

    await prisma.service.delete({
      where: { id: serviceId },
    });

    return NextResponse.json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("DELETE /api/services/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete service", details: message },
      { status: 500 }
    );
  }
}
