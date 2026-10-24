export const MAINTENANCE_PATH = "/maintenance";
/** The Redis key read when `MAINTENANCE_REDIS_KEY` isn't set. */
export const DEFAULT_MAINTENANCE_KEY = "livedocs:maintenance";
/** How long one Redis read answers for, per server instance. */
export const MAINTENANCE_CACHE_MS = 10_000;
/** A slow Redis must never hold a page or API request for long. */
export const MAINTENANCE_TIMEOUT_MS = 1_500;
/** How often an open, visible tab asks whether maintenance started or ended. */
export const MAINTENANCE_POLL_MS = 20_000;
/** Routes that keep answering during maintenance: the status check itself and the health check. */
export const MAINTENANCE_EXEMPT_PATHS = ["/api/maintenance", "/api/health"];
export const MAINTENANCE_MESSAGE =
  "LiveDocs is down for maintenance. Your work is safe; please try again shortly.";
