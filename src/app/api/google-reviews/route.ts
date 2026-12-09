import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import {
  ensureMockReviewsSeededIfEmpty,
  getGoogleReviewsConfig,
} from "@/lib/googleReviews";
import { getOrCreateGoogleSyncState } from "@/lib/googleReviewCron";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const includeAll = url.searchParams.get("all") === "true";
  const limitParam = Number(url.searchParams.get("limit") || 50);
  const take = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 100) : 50;

  try {
    const config = getGoogleReviewsConfig();

    if (includeAll) {
      const auth = await requireAuthRole(request, ["ADMIN"]);
      if (!auth.authorized) return auth.response;

      const reviews = await prisma.googleReview.findMany({
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take,
      });

      const visibleReviews = reviews.filter((r) => r.isVisible);
      const totalVisible = visibleReviews.length;
      const avgRating =
        totalVisible > 0
          ? Number(
              (
                visibleReviews.reduce((acc, r) => acc + r.rating, 0) /
                totalVisible
              ).toFixed(1)
            )
          : 5.0;

      const syncState = await getOrCreateGoogleSyncState();

      return NextResponse.json({
        success: true,
        reviews,
        config: {
          ...config,
          hasCronSecret: Boolean((process.env.CRON_SECRET || "").trim()),
        },
        syncState,
        stats: {
          averageRating: avgRating,
          totalCount: totalVisible,
          allCount: reviews.length,
          mockCount: reviews.filter((r) => r.source === "MOCK_DEV").length,
          liveCount: reviews.filter((r) => r.source === "GOOGLE_PLACES").length,
          hiddenCount: reviews.filter((r) => !r.isVisible).length,
        },
      });
    }

    // Public read path: auto-seed dev mock samples once if DB table is empty in MOCK mode
    await ensureMockReviewsSeededIfEmpty();

    const reviews = await prisma.googleReview.findMany({
      where: { isVisible: true },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      take,
      select: {
        id: true,
        authorName: true,
        authorPhotoUrl: true,
        authorProfileUrl: true,
        rating: true,
        comment: true,
        relativeTimeText: true,
        publishedAt: true,
        ownerReply: true,
        ownerReplyAt: true,
        source: true,
      },
    });

    const totalCount = reviews.length;
    const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let ratingSum = 0;

    for (const r of reviews) {
      const clamped = Math.min(5, Math.max(1, r.rating));
      breakdown[clamped] = (breakdown[clamped] || 0) + 1;
      ratingSum += r.rating;
    }

    const averageRating =
      totalCount > 0 ? Number((ratingSum / totalCount).toFixed(1)) : 5.0;

    return NextResponse.json({
      success: true,
      reviews,
      stats: {
        averageRating,
        totalCount,
        breakdown,
      },
      mode: config.effectiveMode,
      googleReviewUrl: config.googleReviewUrl,
    });
  } catch (error: any) {
    console.error("GET /api/google-reviews error:", error);
    return NextResponse.json(
      { error: "Failed to load Google reviews", details: error.message },
      { status: 500 }
    );
  }
}
