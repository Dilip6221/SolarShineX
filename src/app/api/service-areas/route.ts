import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireAuthRole } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const sessionUser = await getSessionUser(request);
    const isAdmin = sessionUser?.role === "ADMIN";
    const areas = await (prisma as any).serviceArea.findMany({
      where: isAdmin ? {} : { isActive: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, pincode: true, isActive: true },
    });
    return NextResponse.json({ success: true, areas });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("GET /api/service-areas error:", error);
    return NextResponse.json(
      { error: "Failed to load service areas", details: message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authCheck = await requireAuthRole(request, ["ADMIN"]);
  if (!authCheck.authorized) return authCheck.response;

  try {
    const body = await request.json();
    const action = String(body.action || "CREATE").toUpperCase();

    if (action === "CREATE") {
      const name = String(body.name || "").trim();
      const pincode = String(body.pincode || "").replace(/\D/g, "").trim();

      if (!name || !/^\d{6}$/.test(pincode)) {
        return NextResponse.json(
          { error: "Area name and a valid 6-digit pincode are required." },
          { status: 400 }
        );
      }

      const existing = await (prisma as any).serviceArea.findUnique({
        where: { pincode },
      });
      if (existing) {
        return NextResponse.json(
          { error: "This pincode is already configured." },
          { status: 409 }
        );
      }

      const area = await (prisma as any).serviceArea.create({
        data: { name, pincode, isActive: body.isActive !== false },
      });

      return NextResponse.json({ success: true, area }, { status: 201 });
    }

    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "A valid area id is required." }, { status: 400 });
    }

    if (action === "UPDATE") {
      const name = String(body.name || "").trim();
      const pincode = String(body.pincode || "").replace(/\D/g, "").trim();
      if (!name || !/^\d{6}$/.test(pincode)) {
        return NextResponse.json(
          { error: "Area name and a valid 6-digit pincode are required." },
          { status: 400 }
        );
      }

      const duplicate = await (prisma as any).serviceArea.findFirst({
        where: { pincode, id: { not: id } },
      });
      if (duplicate) {
        return NextResponse.json({ error: "This pincode is already configured." }, { status: 409 });
      }

      const area = await (prisma as any).serviceArea.update({
        where: { id },
        data: {
          name,
          pincode,
          ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        },
      });
      return NextResponse.json({ success: true, area });
    }

    if (action === "TOGGLE") {
      const current = await (prisma as any).serviceArea.findUnique({ where: { id } });
      if (!current) return NextResponse.json({ error: "Service area not found." }, { status: 404 });
      const area = await (prisma as any).serviceArea.update({
        where: { id },
        data: { isActive: !current.isActive },
      });
      return NextResponse.json({ success: true, area });
    }

    if (action === "DELETE") {
      await (prisma as any).serviceArea.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown service area action." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("POST /api/service-areas error:", error);
    return NextResponse.json(
      { error: "Failed to manage service areas", details: message },
      { status: 500 }
    );
  }
}
