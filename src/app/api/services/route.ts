import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { serializeServiceRecord } from "@/lib/serviceContent";
import { DEFAULT_CLEANING_SERVICES } from "@/lib/defaultServices";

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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeAll = searchParams.get("all") === "true";

  if (includeAll) {
    const authCheck = await requireAuthRole(request, ["ADMIN", "TECHNICIAN"]);
    if (!authCheck.authorized) return authCheck.response;
  }

  try {
    const count = await prisma.service.count();
    if (count === 0) {
      for (const s of DEFAULT_CLEANING_SERVICES) {
        await prisma.service.create({ data: s });
      }
    }

    const services = await prisma.service.findMany({
      where: includeAll ? {} : { isActive: true },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    });

    return NextResponse.json({
      success: true,
      services: services.map(serializeServiceRecord),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("GET /api/services error:", error);
    return NextResponse.json(
      { error: "Failed to fetch services", details: message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const body = await request.json();
    const {
      title,
      slug,
      badge,
      tagline,
      shortDesc,
      description,
      duration,
      isFeatured,
      coverImageUrl,
      coverImagePublicId,
      heroTitle,
      heroSubtitle,
      heroVideoUrl,
      heroVideoPublicId,
      warrantyText,
      icon,
      iconColor,
      bgColor,
      borderColor,
      features,
      procedures,
      benefits,
      interactiveSections,
      beforeAfterItems,
      packages,
      faqs,
      price,
      isActive,
      order,
    } = body;

    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 }
      );
    }

    let cleanSlug = slug
      ? String(slug).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "")
      : String(title)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");

    if (!cleanSlug) cleanSlug = `service-${Date.now()}`;

    const existing = await prisma.service.findUnique({
      where: { slug: cleanSlug },
    });
    if (existing) {
      cleanSlug = `${cleanSlug}-${Date.now().toString().slice(-4)}`;
    }

    const service = await prisma.service.create({
      data: {
        title: String(title).trim(),
        slug: cleanSlug,
        badge: badge ? String(badge).trim() : "Solar Service",
        tagline: tagline ? String(tagline).trim() : null,
        shortDesc: shortDesc ? String(shortDesc).trim() : "",
        description: String(description).trim(),
        duration: duration ? String(duration).trim() : null,
        isFeatured: Boolean(isFeatured),
        coverImageUrl: coverImageUrl ? String(coverImageUrl).trim() : null,
        coverImagePublicId: coverImagePublicId ? String(coverImagePublicId).trim() : null,
        heroTitle: heroTitle ? String(heroTitle).trim() : null,
        heroSubtitle: heroSubtitle ? String(heroSubtitle).trim() : null,
        heroVideoUrl: heroVideoUrl ? String(heroVideoUrl).trim() : null,
        heroVideoPublicId: heroVideoPublicId ? String(heroVideoPublicId).trim() : null,
        warrantyText: warrantyText ? String(warrantyText).trim() : null,
        icon: icon || "Droplets",
        iconColor: iconColor || "text-emerald-400",
        bgColor: bgColor || "bg-emerald-500/10",
        borderColor: borderColor || "border-emerald-500/20",
        features: serializeJsonList(features),
        proceduresJson: serializeJsonList(procedures),
        benefitsJson: serializeJsonList(benefits),
        sectionsJson: JSON.stringify(Array.isArray(interactiveSections) ? interactiveSections : []),
        beforeAfterJson: JSON.stringify(Array.isArray(beforeAfterItems) ? beforeAfterItems : []),
        packagesJson: JSON.stringify(Array.isArray(packages) ? packages : []),
        faqsJson: JSON.stringify(Array.isArray(faqs) ? faqs : []),
        price: price ? Number(price) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        order: order ? Number(order) : 0,
      },
    });

    return NextResponse.json(
      {
        success: true,
        service: serializeServiceRecord(service),
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("POST /api/services error:", error);
    return NextResponse.json(
      { error: "Failed to create service", details: message },
      { status: 500 }
    );
  }
}
