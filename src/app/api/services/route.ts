import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";

// Default Seed Services (Authentic SolarShineX Core Engineering - Zero Robotics)
const DEFAULT_SERVICES = [
  {
    slug: "soft-water-wash",
    title: "Zero-Mineral Soft Water Jet Wash",
    badge: "Core Engineering",
    shortDesc: "TDS < 30 PPM pure demineralized wash leaving zero scaling or mineral burns",
    description:
      "Standard municipal tap water contains calcium and magnesium that bakes onto hot solar glass, causing irreversible scaling. SolarShineX uses 100% containerized demineralized pure soft water (TDS < 30 PPM) delivering zero scaling, zero mineral residue, and 100% factory AR coating protection.",
    icon: "Droplets",
    iconColor: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    features: JSON.stringify([
      "TDS < 30 PPM Pure RO Water",
      "Protects Factory Nano-Coating",
      "Eliminates Mineral Chalk Burns",
    ]),
    price: 699,
    isActive: true,
    order: 1,
  },
  {
    slug: "thermal-drone-scan",
    title: "Thermal Drone Hotspot AI Scan",
    badge: "Aerial Radiometric AI",
    shortDesc: "FLIR radiometric drone scan detecting micro-cracks & defective bypass diodes",
    description:
      "Severely soiled or fractured solar cells develop internal resistance and overheat into micro-hotspots, posing severe fire hazards and string dropouts. Our radiometric FLIR drone cameras scan 10 MW in 45 minutes, tagging GPS coordinates of dead bypass diodes and defective cells.",
    icon: "Flame",
    iconColor: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/25",
    features: JSON.stringify([
      "±0.5°C Radiometric Sensitivity",
      "Early Fire Hazard Prevention",
      "GPS Geo-Tagged Defect Map",
    ]),
    price: 1499,
    isActive: true,
    order: 2,
  },
  {
    slug: "inverter-electrical-health",
    title: "Inverter & DC Electrical Telemetry",
    badge: "Telemetry & Diagnostics",
    shortDesc: "DC isolators, MC4 connectors & inverter error code telemetry audit",
    description:
      "Comprehensive diagnostic audit of DC isolators, array junction boxes for moisture/corrosion ingress, MC4 connector contact resistance, system earthing continuity, and inverter event logs to restore maximum MPPT tracking efficiency.",
    icon: "Activity",
    iconColor: "text-sky-400",
    bgColor: "bg-sky-500/10",
    borderColor: "border-sky-500/25",
    features: JSON.stringify([
      "DC/AC Voltage Telemetry",
      "Earthing Continuity Test",
      "Fastener Rust & Torque Audit",
    ]),
    price: 999,
    isActive: true,
    order: 3,
  },
  {
    slug: "turnkey-solar-amc",
    title: "Turnkey Annual Solar AMC",
    badge: "Insured Asset Care",
    shortDesc: "Scheduled monthly wash cycles, 24/7 crew dispatch & yield guarantee",
    description:
      "Complete hands-off solar plant asset management. Includes scheduled monthly wash visits, storm emergency dispatch within 2 hours, continuous generation monitoring, and comprehensive ₹10 Cr insured yield warranty.",
    icon: "ShieldCheck",
    iconColor: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/25",
    features: JSON.stringify([
      "Scheduled Monthly Cycles",
      "< 2 Hr Rapid Emergency Dispatch",
      "₹10 Cr Insured Yield Guarantee",
    ]),
    price: 3499,
    isActive: true,
    order: 4,
  },
  {
    slug: "whatsapp-telemetry-proof",
    title: "Before & After WhatsApp Telemetry",
    badge: "Instant Verification",
    shortDesc: "Timestamped photo audit, TDS logs & power boost proof to phone",
    description:
      "Complete transparency for every cleaning session. Our technicians log high-resolution before/after photos with GPS watermarks, certified water TDS readings, and real-time generation boost delivered directly to your WhatsApp.",
    icon: "FileCheck",
    iconColor: "text-purple-400",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/25",
    features: JSON.stringify([
      "Timestamp & GPS Watermark",
      "Instant WhatsApp PDF Telemetry",
      "Power Generation Surge Log",
    ]),
    price: 499,
    isActive: true,
    order: 5,
  },
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get("all") === "true";

    // Auto-seed default services if table is empty
    const count = await prisma.service.count();
    if (count === 0) {
      for (const s of DEFAULT_SERVICES) {
        await prisma.service.create({ data: s });
      }
    }

    const services = await prisma.service.findMany({
      where: includeAll ? {} : { isActive: true },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    });

    return NextResponse.json({
      success: true,
      services: services.map((s) => ({
        ...s,
        features: s.features ? JSON.parse(s.features) : [],
      })),
    });
  } catch (error: any) {
    console.error("GET /api/services error:", error);
    return NextResponse.json(
      { error: "Failed to fetch services", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    // RBAC: Only Administrators can create new services
    const authCheck = await requireAuthRole(request, ["ADMIN"]);
    if (!authCheck.authorized) {
      return authCheck.response;
    }

    const body = await request.json();
    const {
      title,
      slug,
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

    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 }
      );
    }

    // Auto generate slug if missing
    let cleanSlug = slug
      ? slug.toLowerCase().replace(/[^a-z0-9-]/g, "-")
      : title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");

    // Check duplicate slug
    const existing = await prisma.service.findUnique({
      where: { slug: cleanSlug },
    });
    if (existing) {
      cleanSlug = `${cleanSlug}-${Date.now().toString().slice(-4)}`;
    }

    const service = await prisma.service.create({
      data: {
        title,
        slug: cleanSlug,
        badge: badge || "Solar Service",
        shortDesc: shortDesc || "",
        description,
        icon: icon || "Droplets",
        iconColor: iconColor || "text-emerald-400",
        bgColor: bgColor || "bg-emerald-500/10",
        borderColor: borderColor || "border-emerald-500/20",
        features: Array.isArray(features)
          ? JSON.stringify(features)
          : typeof features === "string"
          ? JSON.stringify(features.split("\n").map((f: string) => f.trim()).filter(Boolean))
          : JSON.stringify([]),
        price: price ? Number(price) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        order: order ? Number(order) : 0,
      },
    });

    return NextResponse.json({
      success: true,
      service: {
        ...service,
        features: service.features ? JSON.parse(service.features) : [],
      },
    });
  } catch (error: any) {
    console.error("POST /api/services error:", error);
    return NextResponse.json(
      { error: "Failed to create service", details: error.message },
      { status: 500 }
    );
  }
}
