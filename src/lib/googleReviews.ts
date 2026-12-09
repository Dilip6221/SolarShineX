import { prisma } from "@/lib/prisma";

export type GoogleReviewsEffectiveMode = "MOCK" | "LIVE";

export interface GoogleReviewsConfigStatus {
  modeSetting: string;
  effectiveMode: GoogleReviewsEffectiveMode;
  hasPlaceId: boolean;
  hasApiKey: boolean;
  placeIdMasked: string | null;
  googleReviewUrl: string | null;
}

export function getGoogleReviewsConfig(): GoogleReviewsConfigStatus {
  const modeSetting = (process.env.GOOGLE_REVIEWS_MODE || "auto").trim().toLowerCase();
  const placeId = (process.env.GOOGLE_PLACE_ID || "").trim();
  const apiKey = (process.env.GOOGLE_PLACES_API_KEY || "").trim();
  const googleReviewUrl = (process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL || "").trim() || null;

  const hasPlaceId = placeId.length > 0;
  const hasApiKey = apiKey.length > 0;

  let effectiveMode: GoogleReviewsEffectiveMode = "MOCK";
  if (modeSetting === "live") {
    effectiveMode = hasPlaceId && hasApiKey ? "LIVE" : "MOCK";
  } else if (modeSetting !== "mock" && hasPlaceId && hasApiKey) {
    effectiveMode = "LIVE";
  }

  const placeIdMasked = hasPlaceId
    ? placeId.length > 10
      ? `${placeId.slice(0, 6)}...${placeId.slice(-4)}`
      : `${placeId.slice(0, 3)}***`
    : null;

  return {
    modeSetting,
    effectiveMode,
    hasPlaceId,
    hasApiKey,
    placeIdMasked,
    googleReviewUrl,
  };
}

interface MockReviewSeed {
  googleReviewId: string;
  authorName: string;
  rating: number;
  comment: string;
  relativeTimeText: string;
  daysAgo: number;
  ownerReply?: string;
  replyDaysAgo?: number;
}

const MOCK_REVIEW_SEEDS: MockReviewSeed[] = [
  {
    googleReviewId: "mock_ssx_01",
    authorName: "Rajeshbhai Patel",
    rating: 5,
    comment:
      "Booked SolarShineX for our 10 kW rooftop plant. Their team checked water TDS right in front of us (22 PPM pure DM water) and uploaded before/after thermal & cleaning photos in our portal. Daily generation jumped by 24% the very next day!",
    relativeTimeText: "2 days ago",
    daysAgo: 2,
    ownerReply:
      "Thank you Rajeshbhai! Glad our pure DM wash helped boost your 10 kW generation back to peak efficiency.",
    replyDaysAgo: 1,
  },
  {
    googleReviewId: "mock_ssx_02",
    authorName: "Sneha Desai",
    rating: 5,
    comment:
      "Earlier we used borewell water with local cleaners and saw white scaling marks on our glass. SolarShineX technicians used soft microfiber rotary brushes and pure demineralized water—zero scratches and crystal clear panels.",
    relativeTimeText: "1 week ago",
    daysAgo: 7,
  },
  {
    googleReviewId: "mock_ssx_03",
    authorName: "Mehta TexFab Industries",
    rating: 5,
    comment:
      "Very disciplined industrial crew with proper EN safety harnesses for our 60 kW factory shed. Love that we get a verified digital cleaning & inverter health report after every AMC visit.",
    relativeTimeText: "2 weeks ago",
    daysAgo: 14,
    ownerReply:
      "Appreciate your trust in our Quarterly & Monthly Commercial AMC team! See you on the next scheduled cycle.",
    replyDaysAgo: 12,
  },
  {
    googleReviewId: "mock_ssx_04",
    authorName: "Vikram Solanki",
    rating: 5,
    comment:
      "Super smooth online booking and punctual arrival at the exact 9:00 AM slot. Cleaned 18 panels thoroughly including bird droppings along the aluminum frame corners.",
    relativeTimeText: "3 weeks ago",
    daysAgo: 21,
  },
  {
    googleReviewId: "mock_ssx_05",
    authorName: "Dr. Harshad Jadeja",
    rating: 4,
    comment:
      "Professional service and transparent pricing. Technician explained the inverter kW output difference clearly and left the terrace spotless.",
    relativeTimeText: "1 month ago",
    daysAgo: 32,
  },
  {
    googleReviewId: "mock_ssx_06",
    authorName: "Priya Nair",
    rating: 5,
    comment:
      "Switched to the Pro Max Annual Maintenance plan after seeing their single-visit results. Having the TDS reading and live job status online makes maintenance effortless.",
    relativeTimeText: "1 month ago",
    daysAgo: 40,
  },
];

function daysAgoDate(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export async function upsertMockGoogleReviews(): Promise<number> {
  const now = new Date();
  let count = 0;

  for (const seed of MOCK_REVIEW_SEEDS) {
    const publishedAt = daysAgoDate(seed.daysAgo);
    const ownerReplyAt =
      seed.ownerReply && seed.replyDaysAgo !== undefined
        ? daysAgoDate(seed.replyDaysAgo)
        : null;

    await prisma.googleReview.upsert({
      where: { googleReviewId: seed.googleReviewId },
      create: {
        googleReviewId: seed.googleReviewId,
        placeId: "DEV_MOCK_PLACE",
        authorName: seed.authorName,
        rating: seed.rating,
        comment: seed.comment,
        languageCode: "en",
        relativeTimeText: seed.relativeTimeText,
        publishedAt,
        ownerReply: seed.ownerReply || null,
        ownerReplyAt,
        source: "MOCK_DEV",
        isVisible: true,
        fetchedAt: now,
      },
      update: {
        authorName: seed.authorName,
        rating: seed.rating,
        comment: seed.comment,
        relativeTimeText: seed.relativeTimeText,
        fetchedAt: now,
      },
    });
    count++;
  }

  return count;
}

/**
 * Automatically populates dev mock reviews once on initial fresh DB when empty
 * and integration is running in MOCK mode. Skips if Admin intentionally cleared/emptied reviews.
 */
export async function ensureMockReviewsSeededIfEmpty(): Promise<void> {
  const config = getGoogleReviewsConfig();
  if (config.effectiveMode !== "MOCK") return;

  const syncConfig = await prisma.googleReviewSyncConfig.findUnique({
    where: { key: "default" },
    select: { lastStatus: true },
  });
  if (syncConfig?.lastStatus === "CLEARED_MOCK" || syncConfig?.lastStatus === "EMPTY") {
    return;
  }

  const totalCount = await prisma.googleReview.count();
  if (totalCount === 0) {
    await upsertMockGoogleReviews();
  }
}

export interface SyncGoogleReviewsResult {
  mode: GoogleReviewsEffectiveMode;
  syncedCount: number;
  deletedMockCount: number;
  placeName?: string;
  googleRating?: number;
  userRatingCount?: number;
  message: string;
}

export async function syncGoogleReviews(options?: {
  clearMockOnLive?: boolean;
}): Promise<SyncGoogleReviewsResult> {
  const config = getGoogleReviewsConfig();

  if (config.effectiveMode === "MOCK") {
    const syncedCount = await upsertMockGoogleReviews();
    return {
      mode: "MOCK",
      syncedCount,
      deletedMockCount: 0,
      message:
        "Dev/Mock Mode active (GOOGLE_PLACE_ID / GOOGLE_PLACES_API_KEY not set). Sample reviews synced safely.",
    };
  }

  const placeId = (process.env.GOOGLE_PLACE_ID || "").trim();
  const apiKey = (process.env.GOOGLE_PLACES_API_KEY || "").trim();

  // Google Places API (New) v1 endpoint
  const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(
    placeId
  )}?languageCode=en`;

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "id,displayName,rating,userRatingCount,reviews,googleMapsUri",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Google Places API returned ${response.status}: ${errText || response.statusText}`
    );
  }

  const payload = await response.json();
  const rawReviews = Array.isArray(payload?.reviews) ? payload.reviews : [];
  const now = new Date();
  let syncedCount = 0;

  for (const r of rawReviews) {
    const authorName =
      r?.authorAttribution?.displayName?.trim() || "Google Customer";
    const publishedAt = r?.publishTime ? new Date(r.publishTime) : now;
    const validPublishedAt = Number.isNaN(publishedAt.getTime())
      ? now
      : publishedAt;

    const fallbackId = `g_${placeId}_${authorName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 20)}_${validPublishedAt.getTime()}`;

    const googleReviewId = String(r?.name || fallbackId).slice(0, 190);
    const commentText =
      r?.text?.text || r?.originalText?.text || null;
    const languageCode =
      r?.text?.languageCode || r?.originalText?.languageCode || "en";
    const numericRating = Math.min(5, Math.max(1, Number(r?.rating || 5)));

    await prisma.googleReview.upsert({
      where: { googleReviewId },
      create: {
        googleReviewId,
        placeId,
        authorName,
        authorPhotoUrl: r?.authorAttribution?.photoUri || null,
        authorProfileUrl: r?.authorAttribution?.uri || null,
        rating: numericRating,
        comment: commentText,
        languageCode,
        relativeTimeText: r?.relativePublishTimeDescription || null,
        publishedAt: validPublishedAt,
        source: "GOOGLE_PLACES",
        isVisible: true,
        fetchedAt: now,
      },
      update: {
        placeId,
        authorName,
        authorPhotoUrl: r?.authorAttribution?.photoUri || null,
        authorProfileUrl: r?.authorAttribution?.uri || null,
        rating: numericRating,
        comment: commentText,
        languageCode,
        relativeTimeText: r?.relativePublishTimeDescription || null,
        publishedAt: validPublishedAt,
        source: "GOOGLE_PLACES",
        fetchedAt: now,
      },
    });
    syncedCount++;
  }

  let deletedMockCount = 0;
  if (options?.clearMockOnLive !== false) {
    const del = await prisma.googleReview.deleteMany({
      where: { source: "MOCK_DEV" },
    });
    deletedMockCount = del.count;
  }

  return {
    mode: "LIVE",
    syncedCount,
    deletedMockCount,
    placeName: payload?.displayName?.text || undefined,
    googleRating:
      typeof payload?.rating === "number" ? payload.rating : undefined,
    userRatingCount:
      typeof payload?.userRatingCount === "number"
        ? payload.userRatingCount
        : undefined,
    message: `Synced ${syncedCount} live Google review(s) from Google Places API.`,
  };
}
