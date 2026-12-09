import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthRole } from "@/lib/auth";
import { getGoogleReviewsConfig } from "@/lib/googleReviews";
import {
  runGoogleReviewSyncJob,
  updateGoogleSyncSettings,
} from "@/lib/googleReviewCron";

export async function POST(request: Request) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || "SYNC").toUpperCase();

    if (action === "UPDATE_SYNC_SETTINGS") {
      const autoSyncEnabled =
        typeof body?.autoSyncEnabled === "boolean"
          ? body.autoSyncEnabled
          : undefined;
      const intervalMinutes =
        body?.intervalMinutes !== undefined
          ? Number(body.intervalMinutes)
          : undefined;

      const syncState = await updateGoogleSyncSettings({
        autoSyncEnabled,
        intervalMinutes,
      });

      return NextResponse.json({
        success: true,
        syncState,
        message:
          autoSyncEnabled === true
            ? "Continuous auto-sync enabled."
            : autoSyncEnabled === false
            ? "Auto-sync paused."
            : `Sync interval updated to every ${Math.round(
                syncState.intervalMinutes / 60
              )} hour(s).`,
      });
    }

    if (action === "CLEAR_MOCK") {
      const deleted = await prisma.googleReview.deleteMany({
        where: { source: "MOCK_DEV" },
      });
      await prisma.googleReviewSyncConfig
        .upsert({
          where: { key: "default" },
          create: {
            key: "default",
            autoSyncEnabled: false,
            intervalMinutes: 60,
            lastStatus: "CLEARED_MOCK",
            lastMessage: "Mock reviews cleared by administrator.",
          },
          update: {
            lastStatus: "CLEARED_MOCK",
            lastMessage: "Mock reviews cleared by administrator.",
          },
        })
        .catch(() => {});

      return NextResponse.json({
        success: true,
        deletedCount: deleted.count,
        message: `Removed ${deleted.count} mock review(s).`,
      });
    }

    if (action === "CREATE_MOCK") {
      const authorName = String(body?.authorName || "").trim();
      const rating = Number(body?.rating);
      const comment = body?.comment ? String(body.comment).trim() : null;
      const ownerReply = body?.ownerReply ? String(body.ownerReply).trim() : null;

      if (!authorName || authorName.length < 2) {
        return NextResponse.json(
          { error: "Please enter a valid reviewer name." },
          { status: 400 }
        );
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return NextResponse.json(
          { error: "Rating must be an integer between 1 and 5." },
          { status: 400 }
        );
      }

      const now = new Date();
      const review = await prisma.googleReview.create({
        data: {
          googleReviewId: `mock_custom_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 7)}`,
          placeId: "DEV_MOCK_PLACE",
          authorName,
          rating,
          comment,
          languageCode: "en",
          relativeTimeText: "Just now",
          publishedAt: now,
          ownerReply,
          ownerReplyAt: ownerReply ? now : null,
          source: "MOCK_DEV",
          isVisible: true,
          fetchedAt: now,
        },
      });

      return NextResponse.json({
        success: true,
        review,
        message: "Mock review added for dev testing.",
      });
    }

    // Default: SYNC (runs sync AND auto-arms continuous cron when LIVE mode is active)
    const clearMockOnLive = body?.clearMockOnLive !== false;
    const autoEnableWhenLive = body?.autoEnableWhenLive !== false;

    const jobResult = await runGoogleReviewSyncJob({
      trigger: "MANUAL",
      clearMockOnLive,
      autoEnableWhenLive,
    });
    const config = getGoogleReviewsConfig();

    return NextResponse.json({
      success: true,
      ...(jobResult.syncResult || {}),
      syncState: jobResult.syncState,
      config: {
        ...config,
        hasCronSecret: Boolean((process.env.CRON_SECRET || "").trim()),
      },
    });
  } catch (error: any) {
    console.error("POST /api/google-reviews/sync error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to sync Google reviews" },
      { status: 500 }
    );
  }
}
