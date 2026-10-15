/** Provider/adapter errors can contain SQL parameters, including session tokens. */
export const authLogger = {
  level: "warn" as const,
  log(level: "debug" | "info" | "warn" | "error", ..._details: unknown[]) {
    void _details;
    if (level === "error")
      console.error("Authentication operation failed. Check service connectivity.");
    else if (level === "warn")
      console.warn("Authentication configuration or operation needs attention.");
  },
};
