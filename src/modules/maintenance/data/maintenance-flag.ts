import { MAINTENANCE_CACHE_MS } from "@/modules/maintenance/constants";
import type { MaintenanceStatus } from "@/modules/maintenance/types";
import { parseMaintenanceFlag } from "@/modules/maintenance/utils/maintenance-routing";

const FAILURE_LOG_MS = 60_000;

/**
 * Reads the maintenance flag through a short per-instance cache, so the burst of requests behind
 * one page costs one Redis read. Concurrent callers share a read in flight. A failed read keeps
 * the last state this instance saw; with none, it reports `unknown` and the app stays up.
 */
export function maintenanceFlag(
  read: (() => Promise<unknown>) | null,
  now: () => number = Date.now,
) {
  let cached: { status: MaintenanceStatus; until: number } | undefined;
  let inFlight: Promise<MaintenanceStatus> | undefined;
  let lastKnown: MaintenanceStatus | undefined;
  let lastFailureLog = -Infinity;

  async function load(): Promise<MaintenanceStatus> {
    let status: MaintenanceStatus;
    try {
      status = parseMaintenanceFlag(await read!()) ? "enabled" : "disabled";
      lastKnown = status;
    } catch {
      if (now() - lastFailureLog >= FAILURE_LOG_MS) {
        lastFailureLog = now();
        console.error("Could not read the maintenance flag; using the last known state.");
      }
      status = lastKnown ?? "unknown";
    }
    cached = { status, until: now() + MAINTENANCE_CACHE_MS };
    return status;
  }

  return {
    async status(): Promise<MaintenanceStatus> {
      // Without Redis configured, maintenance mode simply doesn't exist.
      if (!read) return "disabled";
      if (cached && cached.until > now()) return cached.status;
      inFlight ??= load().finally(() => {
        inFlight = undefined;
      });
      return inFlight;
    },
  };
}
