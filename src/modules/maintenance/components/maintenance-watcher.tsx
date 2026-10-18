"use client";

import { useEffect } from "react";
import { MAINTENANCE_POLL_MS } from "@/modules/maintenance/constants";
import type { MaintenanceResponse } from "@/modules/maintenance/types";
import { shouldReloadForMaintenance } from "@/modules/maintenance/utils/maintenance-routing";

/**
 * Moves an open tab into or out of maintenance without a manual refresh. It asks the server while
 * the tab is visible, and again when it comes back to the foreground or online, then reloads so
 * the proxy routes it exactly like a new request. Polling suits serverless hosting better than a
 * held-open stream, and the server's cache makes each check cheap.
 */
export function MaintenanceWatcher() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;

    async function check() {
      clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch("/api/maintenance", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.ok) {
          const body = (await response.json()) as MaintenanceResponse;
          if (shouldReloadForMaintenance(window.location.pathname, body.maintenance)) {
            window.location.reload();
            return;
          }
        }
      } catch {
        // Offline or aborted: the next check, or coming back online, tries again.
      }
      timer = setTimeout(check, MAINTENANCE_POLL_MS);
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    timer = setTimeout(check, MAINTENANCE_POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, []);
  return null;
}
