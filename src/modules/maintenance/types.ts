/** `unknown` means the flag couldn't be read and nothing was seen before: the app fails open. */
export type MaintenanceStatus = "enabled" | "disabled" | "unknown";

/** What `GET /api/maintenance` returns; `null` while the state is unknown. */
export type MaintenanceResponse = { maintenance: boolean | null };
