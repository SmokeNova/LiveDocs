import { Redis } from "@upstash/redis";
import { z } from "zod";
import { DEFAULT_MAINTENANCE_KEY, MAINTENANCE_TIMEOUT_MS } from "@/modules/maintenance/constants";
import { maintenanceFlag } from "@/modules/maintenance/data/maintenance-flag";

// HTTPS only, except a local stand-in for tests.
const restUrl = z
  .url()
  .refine((value) => /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(`${value}/`));

/**
 * Reads the flag from Upstash Redis over REST. The app never writes it, so the read-only token is
 * enough. Imported by the proxy and route handlers only, so the token never reaches a browser.
 */
function redisReader() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url && !token) return null;
  if (!restUrl.safeParse(url).success || !token) {
    // Never echo the configured values.
    console.error(
      "Maintenance mode is off: set both UPSTASH_REDIS_REST_URL (HTTPS) and UPSTASH_REDIS_REST_TOKEN.",
    );
    return null;
  }
  const key = process.env.MAINTENANCE_REDIS_KEY?.trim() || DEFAULT_MAINTENANCE_KEY;
  const redis = new Redis({
    url,
    token,
    retry: false,
    signal: () => AbortSignal.timeout(MAINTENANCE_TIMEOUT_MS),
    // The flag is a plain value; don't let the client turn "true" into anything else.
    automaticDeserialization: false,
  });
  return () => redis.get<string>(key);
}

let flag: ReturnType<typeof maintenanceFlag> | undefined;

export function getMaintenanceStatus() {
  return (flag ??= maintenanceFlag(redisReader())).status();
}
