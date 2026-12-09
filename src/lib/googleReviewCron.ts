import { prisma } from "@/lib/prisma";
import {
  getGoogleReviewsConfig,
  syncGoogleReviews,
  SyncGoogleReviewsResult,
} from "@/lib/googleReviews";

export interface SyncStateDTO {
  id: number;
  key: string;
  autoSyncEnabled: boolean;
  intervalMinutes: number;
  lastSyncedAt: string | null;
  nextRunAt: string | null;
  lastStatus: string;
  lastMessage: string | null;
  totalRuns: number;
  updatedAt: string;
}

const DEFAULT_INTERVAL_MINUTES = 60; // 1 hour (~744 calls/month within 1,000 free quota)
const TICK_CHECK_INTERVAL_MS = 5 * 60 * 1000; // Check DB schedule every 5 minutes

const globalForCron = globalThis as unknown as {
  __ssxGoogleCronStarted?: boolean;
  __ssxGoogleSyncRunning?: boolean;
};

function serializeState(row: {
  id: number;
  key: string;
  autoSyncEnabled: boolean;
  intervalMinutes: number;
  lastSyncedAt: Date | null;
  nextRunAt: Date | null;
  lastStatus: string;
  lastMessage: string | null;
  totalRuns: number;
  updatedAt: Date;
}): SyncStateDTO {
  return {
    id: row.id,
    key: row.key,
    autoSyncEnabled: row.autoSyncEnabled,
    intervalMinutes: row.intervalMinutes,
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
    nextRunAt: row.nextRunAt ? row.nextRunAt.toISOString() : null,
    lastStatus: row.lastStatus,
    lastMessage: row.lastMessage,
    totalRuns: row.totalRuns,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getOrCreateGoogleSyncState(): Promise<SyncStateDTO> {
  const row = await prisma.googleReviewSyncConfig.upsert({
    where: { key: "default" },
    create: {
      key: "default",
      autoSyncEnabled: false,
      intervalMinutes: DEFAULT_INTERVAL_MINUTES,
      lastStatus: "IDLE",
      lastMessage: "Auto-sync is ready. Click Sync in Live mode to start continuous background syncing.",
    },
    update: {},
  });

  return serializeState(row);
}

export async function updateGoogleSyncSettings(input: {
  autoSyncEnabled?: boolean;
  intervalMinutes?: number;
}): Promise<SyncStateDTO> {
  const current = await getOrCreateGoogleSyncState();
  const nextEnabled =
    typeof input.autoSyncEnabled === "boolean"
      ? input.autoSyncEnabled
      : current.autoSyncEnabled;

  let nextInterval = current.intervalMinutes;
  if (input.intervalMinutes !== undefined) {
    const parsed = Number(input.intervalMinutes);
    if (!Number.isFinite(parsed) || parsed < 15 || parsed > 10080) {
      throw new Error("Sync interval must be between 15 minutes and 7 days (10080 mins).");
    }
    nextInterval = Math.round(parsed);
  }

  let nextRunAt: Date | null = current.nextRunAt ? new Date(current.nextRunAt) : null;
  let nextStatus = current.lastStatus;
  let nextMessage = current.lastMessage;

  if (nextEnabled) {
    // Schedule next run relative to last sync (or immediately on next tick if never synced)
    const baseMs = current.lastSyncedAt
      ? new Date(current.lastSyncedAt).getTime()
      : Date.now() - nextInterval * 60_000;
    const candidateMs = baseMs + nextInterval * 60_000;
    nextRunAt = new Date(Math.max(Date.now(), candidateMs));

    if (input.autoSyncEnabled === true && !current.autoSyncEnabled) {
      const cfg = getGoogleReviewsConfig();
      nextStatus = cfg.effectiveMode === "LIVE" ? "ARMED_LIVE" : "ARMED_MOCK";
      nextMessage =
        cfg.effectiveMode === "LIVE"
          ? `Continuous auto-sync enabled (every ${Math.round(nextInterval / 60)}h).`
          : "Auto-sync armed. Live sync will run automatically once Google Place ID & API Key are configured in .env.";
    }
  } else {
    nextRunAt = null;
    if (input.autoSyncEnabled === false && current.autoSyncEnabled) {
      nextStatus = "PAUSED";
      nextMessage = "Auto-sync paused by administrator.";
    }
  }

  const updated = await prisma.googleReviewSyncConfig.update({
    where: { key: "default" },
    data: {
      autoSyncEnabled: nextEnabled,
      intervalMinutes: nextInterval,
      nextRunAt,
      lastStatus: nextStatus,
      lastMessage: nextMessage,
    },
  });

  return serializeState(updated);
}

export async function runGoogleReviewSyncJob(options: {
  trigger: "MANUAL" | "CRON" | "EXTERNAL_CRON";
  clearMockOnLive?: boolean;
  force?: boolean;
  autoEnableWhenLive?: boolean;
}): Promise<{
  skipped?: boolean;
  reason?: string;
  syncResult?: SyncGoogleReviewsResult;
  syncState: SyncStateDTO;
}> {
  const currentState = await getOrCreateGoogleSyncState();
  const config = getGoogleReviewsConfig();

  if (options.trigger === "CRON") {
    if (!currentState.autoSyncEnabled) {
      return { skipped: true, reason: "Auto-sync is disabled", syncState: currentState };
    }
    if (
      currentState.nextRunAt &&
      Date.now() < new Date(currentState.nextRunAt).getTime()
    ) {
      return {
        skipped: true,
        reason: "Next scheduled run window not reached yet",
        syncState: currentState,
      };
    }
    if (config.effectiveMode !== "LIVE") {
      const postponedNextRun = new Date(
        Date.now() + currentState.intervalMinutes * 60_000
      );
      const updated = await prisma.googleReviewSyncConfig.update({
        where: { key: "default" },
        data: {
          nextRunAt: postponedNextRun,
          lastStatus: "SKIPPED_MOCK",
          lastMessage:
            "Auto-sync is armed. Waiting for live GOOGLE_PLACE_ID & GOOGLE_PLACES_API_KEY in .env.",
        },
      });
      return {
        skipped: true,
        reason: "Running in MOCK mode; live keys not configured",
        syncState: serializeState(updated),
      };
    }
  }

  if (
    options.trigger === "EXTERNAL_CRON" &&
    !currentState.autoSyncEnabled &&
    !options.force
  ) {
    return {
      skipped: true,
      reason: "Auto-sync is paused by administrator",
      syncState: currentState,
    };
  }

  if (globalForCron.__ssxGoogleSyncRunning) {
    return {
      skipped: true,
      reason: "Another sync execution is currently in progress",
      syncState: currentState,
    };
  }

  globalForCron.__ssxGoogleSyncRunning = true;
  try {
    const syncResult = await syncGoogleReviews({
      clearMockOnLive: options.clearMockOnLive !== false,
    });

    const now = new Date();
    const shouldEnableAuto =
      currentState.autoSyncEnabled ||
      (Boolean(options.autoEnableWhenLive) && syncResult.mode === "LIVE");

    const nextRunAt = shouldEnableAuto
      ? new Date(now.getTime() + currentState.intervalMinutes * 60_000)
      : null;

    const updated = await prisma.googleReviewSyncConfig.update({
      where: { key: "default" },
      data: {
        autoSyncEnabled: shouldEnableAuto,
        lastSyncedAt: now,
        nextRunAt,
        lastStatus: "SUCCESS",
        lastMessage: `${syncResult.message}${
          shouldEnableAuto && !currentState.autoSyncEnabled
            ? " Continuous auto-sync activated."
            : ""
        }`,
        totalRuns: { increment: 1 },
      },
    });

    return {
      syncResult,
      syncState: serializeState(updated),
    };
  } catch (err: any) {
    const now = new Date();
    const nextRetry = currentState.autoSyncEnabled
      ? new Date(now.getTime() + Math.min(60, currentState.intervalMinutes) * 60_000)
      : null;

    await prisma.googleReviewSyncConfig
      .update({
        where: { key: "default" },
        data: {
          nextRunAt: nextRetry,
          lastStatus: "ERROR",
          lastMessage: err?.message || "Unexpected error during Google review sync",
        },
      })
      .catch(() => {});

    if (options.trigger === "MANUAL") {
      throw err;
    }

    const latest = await getOrCreateGoogleSyncState();
    return {
      skipped: false,
      reason: err?.message || "Sync failed",
      syncState: latest,
    };
  } finally {
    globalForCron.__ssxGoogleSyncRunning = false;
  }
}

export function startGoogleReviewCronScheduler() {
  if (globalForCron.__ssxGoogleCronStarted) return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  globalForCron.__ssxGoogleCronStarted = true;

  const tick = async () => {
    try {
      const res = await runGoogleReviewSyncJob({ trigger: "CRON" });
      if (!res.skipped && res.syncResult) {
        console.log(
          `[SolarShineX GoogleReviews Cron] ${res.syncResult.message} (Next run: ${res.syncState.nextRunAt})`
        );
      }
    } catch (err) {
      console.error("[SolarShineX GoogleReviews Cron] Tick error:", err);
    }
  };

  // Run first check 15s after server boot, then every 5 minutes
  const initialTimer = setTimeout(() => {
    void tick();
  }, 15_000);
  if (typeof initialTimer.unref === "function") {
    initialTimer.unref();
  }

  const intervalTimer = setInterval(() => {
    void tick();
  }, TICK_CHECK_INTERVAL_MS);
  if (typeof intervalTimer.unref === "function") {
    intervalTimer.unref();
  }

  console.log(
    "[SolarShineX GoogleReviews Cron] Background scheduler initialized (checking schedule every 5m)."
  );
}
