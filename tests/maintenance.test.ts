import { describe, expect, it, vi } from "vitest";

import { MAINTENANCE_CACHE_MS } from "@/modules/maintenance/constants";
import { maintenanceFlag } from "@/modules/maintenance/data/maintenance-flag";
import {
  maintenanceDecision,
  parseMaintenanceFlag,
  shouldReloadForMaintenance,
} from "@/modules/maintenance/utils/maintenance-routing";

describe("maintenance flag values", () => {
  it("turns on only for an explicit true", () => {
    for (const on of [true, 1, "true", " TRUE ", "1", "on"])
      expect(parseMaintenanceFlag(on)).toBe(true);
    for (const off of [false, 0, "false", "0", "off", "yes", "", null, undefined, {}])
      expect(parseMaintenanceFlag(off)).toBe(false);
  });
});

describe("maintenance routing", () => {
  it("sends pages to the maintenance page and refuses everything else", () => {
    expect(maintenanceDecision("/articles", "GET", "enabled")).toEqual({
      type: "redirect",
      to: "/maintenance",
    });
    expect(maintenanceDecision("/", "HEAD", "enabled")).toEqual({
      type: "redirect",
      to: "/maintenance",
    });
    expect(maintenanceDecision("/api/articles", "GET", "enabled")).toEqual({ type: "refuse" });
    expect(maintenanceDecision("/api/auth/sign-in/email", "POST", "enabled")).toEqual({
      type: "refuse",
    });
    // Server actions and form posts to page URLs.
    expect(maintenanceDecision("/settings", "POST", "enabled")).toEqual({ type: "refuse" });
  });

  it("keeps the status and health checks and the maintenance page itself", () => {
    for (const path of ["/api/maintenance", "/api/health", "/maintenance"])
      expect(maintenanceDecision(path, "GET", "enabled")).toEqual({ type: "continue" });
    // A prefix match must be a whole segment.
    expect(maintenanceDecision("/api/healthy", "GET", "enabled")).toEqual({ type: "refuse" });
  });

  it("leaves the maintenance page once it's over, and never loops while the state is unknown", () => {
    expect(maintenanceDecision("/maintenance", "GET", "disabled")).toEqual({
      type: "redirect",
      to: "/",
    });
    expect(maintenanceDecision("/maintenance", "GET", "unknown")).toEqual({ type: "continue" });
    expect(maintenanceDecision("/api/articles", "POST", "unknown")).toEqual({ type: "continue" });
    expect(maintenanceDecision("/articles", "GET", "disabled")).toEqual({ type: "continue" });
  });

  it("reloads open tabs only when they're on the wrong side", () => {
    expect(shouldReloadForMaintenance("/articles", true)).toBe(true);
    expect(shouldReloadForMaintenance("/maintenance", true)).toBe(false);
    expect(shouldReloadForMaintenance("/maintenance", false)).toBe(true);
    expect(shouldReloadForMaintenance("/articles", false)).toBe(false);
    expect(shouldReloadForMaintenance("/maintenance", null)).toBe(false);
  });
});

describe("maintenance flag reads", () => {
  it("is off without Redis and never calls it", async () => {
    expect(await maintenanceFlag(null).status()).toBe("disabled");
  });

  it("caches one read per window and shares a read in flight", async () => {
    let clock = 0;
    const read = vi.fn(async () => "true");
    const flag = maintenanceFlag(read, () => clock);
    const [a, b] = await Promise.all([flag.status(), flag.status()]);
    expect([a, b]).toEqual(["enabled", "enabled"]);
    expect(read).toHaveBeenCalledTimes(1);
    clock = MAINTENANCE_CACHE_MS - 1;
    await flag.status();
    expect(read).toHaveBeenCalledTimes(1);
    clock = MAINTENANCE_CACHE_MS;
    read.mockResolvedValueOnce("false");
    expect(await flag.status()).toBe("disabled");
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("keeps the last known state when Redis fails, and fails open with none", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    let clock = 0;
    const read = vi.fn<() => Promise<unknown>>().mockRejectedValue(new Error("down"));
    const fresh = maintenanceFlag(read, () => clock);
    expect(await fresh.status()).toBe("unknown");

    const seen = maintenanceFlag(
      vi
        .fn<() => Promise<unknown>>()
        .mockResolvedValueOnce("on")
        .mockRejectedValue(new Error("down")),
      () => clock,
    );
    expect(await seen.status()).toBe("enabled");
    clock += MAINTENANCE_CACHE_MS;
    expect(await seen.status()).toBe("enabled");
    // Failures are logged at most once a minute, without details.
    expect(error).toHaveBeenCalledWith(
      "Could not read the maintenance flag; using the last known state.",
    );
    error.mockRestore();
  });
});
