import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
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

const SAMPLE_MILESTONES: {
  year: string;
  title: string;
  description: string;
  displayOrder: number;
  media: TimelineMediaItem[];
}[] = [
  {
    year: "2023",
    title: "SolarShineX Founded in Ahmedabad",
    description:
      "Started with a containerized RO+DI soft water unit (< 30 PPM TDS) to protect residential rooftops across Gujarat from hard-water mineral scaling.",
    displayOrder: 1,
    media: [
      { url: "/images/hero/01-soft-water.jpg", resourceType: "image" },
    ],
  },
  {
    year: "2024",
    title: "Robotic Microfiber Crawlers Deployed",
    description:
      "Launched SSX-Crawler Pro™ dual-roller automation capable of cleaning 1,200+ commercial panels per hour with zero anti-reflective coating abrasion.",
    displayOrder: 2,
    media: [
      { url: "/images/hero/06-solarshinex.jpg", resourceType: "image" },
    ],
  },
  {
    year: "2025",
    title: "Commercial, Hospital & Industrial Cleaning Launch",
    description:
      "Scaled dedicated high-capacity tanker RO+DI units and EN-361 harnessed roof teams across malls, hospitals, textile mills, and GIDC manufacturing plants.",
    displayOrder: 3,
    media: [
      {
        url: "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572522/solarshinex/services/factory-cleaning-cover.jpg",
        resourceType: "image",
      },
    ],
  },
  {
    year: "2026",
    title: "15+ MW Under Digital SCADA & AMC",
    description:
      "Expanded to full-stack digital proof telemetry — logging water TDS, before/after site photos, and verified kW generation boosts for every visit.",
    displayOrder: 4,
    media: [
      { url: "/images/hero/04-solar-amc.jpg", resourceType: "image" },
    ],
  },
];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const includeAll = url.searchParams.get("all") === "true";

  try {
    if (includeAll) {
      const auth = await requireAuthRole(request, ["ADMIN"]);
      if (!auth.authorized) return auth.response;

      const rows = await prisma.timelineMilestone.findMany({
        orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
      });

      return NextResponse.json({
        success: true,
        milestones: rows.map(serializeMilestone),
      });
    }

    const rows = await prisma.timelineMilestone.findMany({
      where: { isVisible: true },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    });

    return NextResponse.json({
      success: true,
      milestones: rows.map(serializeMilestone),
    });
  } catch (error: any) {
    console.error("GET /api/timeline error:", error);
    return NextResponse.json(
      { error: "Failed to fetch timeline milestones", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));

    if (String(body?.action || "").toUpperCase() === "SEED_SAMPLES") {
      const existingCount = await prisma.timelineMilestone.count();
      if (existingCount > 0) {
        return NextResponse.json(
          { error: "Timeline already has entries. Add or edit milestones directly." },
          { status: 400 }
        );
      }

      const created = [];
      for (const sample of SAMPLE_MILESTONES) {
        const row = await prisma.timelineMilestone.create({
          data: {
            year: sample.year,
            title: sample.title,
            description: sample.description,
            mediaJson: serializeTimelineMedia(sample.media),
            displayOrder: sample.displayOrder,
            isVisible: true,
          },
        });
        created.push(serializeMilestone(row));
      }

      return NextResponse.json({
        success: true,
        milestones: created,
        message: `Added ${created.length} starter timeline milestones.`,
      });
    }

    const year = String(body?.year || "").trim();
    const title = String(body?.title || "").trim();
    const description =
      typeof body?.description === "string" && body.description.trim()
        ? body.description.trim()
        : null;

    if (!year) {
      return NextResponse.json({ error: "Year / label is required." }, { status: 400 });
    }
    if (!title || title.length < 2) {
      return NextResponse.json({ error: "Milestone title is required." }, { status: 400 });
    }

    let displayOrder: number;
    if (body?.displayOrder !== undefined && Number.isFinite(Number(body.displayOrder))) {
      displayOrder = Math.round(Number(body.displayOrder));
    } else {
      const agg = await prisma.timelineMilestone.aggregate({
        _max: { displayOrder: true },
      });
      displayOrder = (agg._max.displayOrder ?? 0) + 1;
    }

    const rawMedia = Array.isArray(body?.media) ? (body.media as TimelineMediaItem[]) : [];
    const mediaJson = serializeTimelineMedia(rawMedia);
    const isVisible = typeof body?.isVisible === "boolean" ? body.isVisible : true;

    const row = await prisma.timelineMilestone.create({
      data: {
        year,
        title,
        description,
        mediaJson,
        displayOrder,
        isVisible,
      },
    });

    return NextResponse.json({
      success: true,
      milestone: serializeMilestone(row),
    });
  } catch (error: any) {
    console.error("POST /api/timeline error:", error);
    return NextResponse.json(
      { error: "Failed to create milestone", details: error.message },
      { status: 500 }
    );
  }
}
