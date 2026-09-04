const RELATIVE_TIME = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const COMPACT_NUMBER = new Intl.NumberFormat("en", { notation: "standard" });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/**
 * Human-readable "edited" stamp. Locale formatting goes through `Intl` rather
 * than hardcoded strings so this survives i18n later.
 */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const delta = new Date(iso).getTime() - now;
  const magnitude = Math.abs(delta);

  if (magnitude < MINUTE) return "Just now";
  if (magnitude < HOUR) return RELATIVE_TIME.format(Math.round(delta / MINUTE), "minute");
  if (magnitude < DAY) return RELATIVE_TIME.format(Math.round(delta / HOUR), "hour");
  if (magnitude < WEEK) return RELATIVE_TIME.format(Math.round(delta / DAY), "day");
  return RELATIVE_TIME.format(Math.round(delta / WEEK), "week");
}

/** Short form for dense table cells: "2h", "4d", "1w". */
export function formatRelativeTimeShort(iso: string, now: number = Date.now()): string {
  const magnitude = Math.abs(new Date(iso).getTime() - now);

  if (magnitude < MINUTE) return "now";
  if (magnitude < HOUR) return `${Math.round(magnitude / MINUTE)}m`;
  if (magnitude < DAY) return `${Math.round(magnitude / HOUR)}h`;
  if (magnitude < WEEK) return `${Math.round(magnitude / DAY)}d`;
  return `${Math.round(magnitude / WEEK)}w`;
}

export function formatCount(value: number): string {
  return COMPACT_NUMBER.format(value);
}

/** "Sam Reyes" -> "SR". Used for avatar fallbacks. */
export function toInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
