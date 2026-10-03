import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "@/modules/auth/utils/password";
import { parseRuntimeEnv } from "@/modules/auth/utils/env-schema";
import { safeReturnPath } from "@/modules/auth/utils/return-path";

describe("authentication boundaries", () => {
  it.each([
    "https://attacker.example",
    "//attacker.example",
    "/\\attacker.example",
    "/login",
    "/api/auth/sign-out",
    undefined,
    ["/settings"],
  ])("rejects unsafe return path %s", (value) => {
    expect(safeReturnPath(value)).toBe("/articles");
  });
  it("preserves local workspace destinations", () => {
    expect(safeReturnPath("/articles/demo?view=outline")).toBe("/articles/demo?view=outline");
    expect(safeReturnPath("/settings")).toBe("/settings");
  });
  it("reports missing configuration without exposing values", () => {
    expect(() => parseRuntimeEnv({ DATABASE_URL: "a-sensitive-value" })).toThrow("DATABASE_URL");
    expect(() => parseRuntimeEnv({ DATABASE_URL: "a-sensitive-value" })).not.toThrow(
      "a-sensitive-value",
    );
  });
  it("validates the canonical origin and rejects placeholder secrets", () => {
    const valid = {
      DATABASE_URL: "postgresql://user:password@localhost/livedocs",
      BETTER_AUTH_URL: "http://localhost:3000/",
      BETTER_AUTH_SECRET: "a-test-only-secret-at-least-32-characters",
    };
    expect(parseRuntimeEnv(valid).BETTER_AUTH_URL).toBe("http://localhost:3000");
    expect(() => parseRuntimeEnv({ ...valid, BETTER_AUTH_URL: "http://example.com" })).toThrow();
    expect(() =>
      parseRuntimeEnv({ ...valid, BETTER_AUTH_URL: "https://example.com/auth" }),
    ).toThrow();
    expect(() =>
      parseRuntimeEnv({
        ...valid,
        BETTER_AUTH_SECRET: "REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS",
      }),
    ).toThrow();
  });
  it("uses random salts, verifies the entire password and fails closed on corrupt hashes", async () => {
    const password = `${"x".repeat(80)}-alpha`;
    const first = await hashPassword(password);
    const second = await hashPassword(password);
    expect(first).not.toBe(second);
    expect(await verifyPassword({ hash: first, password })).toBe(true);
    expect(await verifyPassword({ hash: first, password: `${"x".repeat(80)}-beta` })).toBe(false);
    expect(await verifyPassword({ hash: "invalid", password })).toBe(false);
  });
});
