import { MAINTENANCE_EXEMPT_PATHS, MAINTENANCE_PATH } from "@/modules/maintenance/constants";
import type { MaintenanceStatus } from "@/modules/maintenance/types";

/** Only an explicit true value can take the whole app down. */
export function parseMaintenanceFlag(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value !== "string") return false;
  return ["true", "1", "on"].includes(value.trim().toLowerCase());
}

const within = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export type MaintenanceDecision =
  { type: "redirect"; to: string } | { type: "refuse" } | { type: "continue" };

/**
 * What the proxy does with a request. During maintenance, pages redirect to the maintenance page
 * and everything else (APIs, form posts, server actions) is refused with a 503. `unknown` fails
 * open, and never ejects someone from the maintenance page, so a Redis outage can't loop.
 */
export function maintenanceDecision(
  pathname: string,
  method: string,
  status: MaintenanceStatus,
): MaintenanceDecision {
  if (status === "disabled" && pathname === MAINTENANCE_PATH) return { type: "redirect", to: "/" };
  if (status !== "enabled" || pathname === MAINTENANCE_PATH) return { type: "continue" };
  if (MAINTENANCE_EXEMPT_PATHS.some((prefix) => within(pathname, prefix)))
    return { type: "continue" };
  const page = !within(pathname, "/api") && (method === "GET" || method === "HEAD");
  return page ? { type: "redirect", to: MAINTENANCE_PATH } : { type: "refuse" };
}

/**
 * Whether an open tab should reload so the proxy can route it. Reloading, not a client
 * transition, keeps one routing policy for new and open pages.
 */
export function shouldReloadForMaintenance(pathname: string, maintenance: boolean | null) {
  if (maintenance === null) return false;
  return maintenance ? pathname !== MAINTENANCE_PATH : pathname === MAINTENANCE_PATH;
}
