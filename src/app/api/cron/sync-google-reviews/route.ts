import crypto from "crypto";
import { NextResponse } from "next/server";
import { runGoogleReviewSyncJob } from "@/lib/googleReviewCron";
import { getGoogleReviewsConfig } from "@/lib/googleReviews";

function isAuthorizedCronRequest(request: Request): {
  ok: boolean;
  reason?: string;
} {
  const configuredSecret = (process.env.CRON_SECRET || "").trim();
  if (!configuredSecret) {
    return {
      ok: false,
      reason: "CRON_SECRET is not configured in environment.",
    };
  }

  const authHeader = request.headers.get("authorization") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerToken = (request.headers.get("x-cron-secret") || "").trim();
  const provided = bearerToken || headerToken;

  if (!provided) {
    return { ok: false, reason: "Missing cron authorization token." };
  }

  const expectedBuf = Buffer.from(configuredSecret);
  const providedBuf = Buffer.from(provided);
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return { ok: false, reason: "Invalid cron secret." };
  }

  return { ok: true };
}

async function handleCron(request: Request) {
  const url = new URL(request.url);
  const auth = isAuthorizedCronRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.reason },
      { status: auth.reason?.includes("not configured") ? 503 : 401 }
    );
  }

  try {
    const force = url.searchParams.get("force") === "true";
    const result = await runGoogleReviewSyncJob({
      trigger: "EXTERNAL_CRON",
      clearMockOnLive: true,
      force,
    });

    const config = getGoogleReviewsConfig();

    return NextResponse.json({
      success: true,
      mode: config.effectiveMode,
      skipped: Boolean(result.skipped),
      reason: result.reason || null,
      syncResult: result.syncResult || null,
      syncState: result.syncState,
    });
  } catch (error: any) {
    console.error("Cron /api/cron/sync-google-reviews error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Cron execution failed" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
