import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await context.params;
    const reviewId = Number(id);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      return NextResponse.json({ error: "Invalid review ID" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const updateData: {
      isVisible?: boolean;
      ownerReply?: string | null;
      ownerReplyAt?: Date | null;
    } = {};

    if (typeof body?.isVisible === "boolean") {
      updateData.isVisible = body.isVisible;
    }

    if ("ownerReply" in body) {
      const cleanedReply =
        typeof body.ownerReply === "string" ? body.ownerReply.trim() : "";
      if (cleanedReply) {
        updateData.ownerReply = cleanedReply;
        updateData.ownerReplyAt = new Date();
      } else {
        updateData.ownerReply = null;
        updateData.ownerReplyAt = null;
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided to update" },
        { status: 400 }
      );
    }

    const updated = await prisma.googleReview.update({
      where: { id: reviewId },
      data: updateData,
    });

    return NextResponse.json({ success: true, review: updated });
  } catch (error: any) {
    console.error("PATCH /api/google-reviews/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to update review", details: error.message },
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
    const reviewId = Number(id);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      return NextResponse.json({ error: "Invalid review ID" }, { status: 400 });
    }

    await prisma.googleReview.delete({
      where: { id: reviewId },
    });

    const remaining = await prisma.googleReview.count();
    if (remaining === 0) {
      await prisma.googleReviewSyncConfig
        .upsert({
          where: { key: "default" },
          create: {
            key: "default",
            autoSyncEnabled: false,
            intervalMinutes: 60,
            lastStatus: "EMPTY",
            lastMessage: "All reviews removed.",
          },
          update: {
            lastStatus: "EMPTY",
            lastMessage: "All reviews removed.",
          },
        })
        .catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/google-reviews/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to delete review", details: error.message },
      { status: 500 }
    );
  }
}
