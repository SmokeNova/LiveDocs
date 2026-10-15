import { afterEach, expect, it, vi } from "vitest";
import { authLogger } from "@/modules/auth/utils/auth-logger";
afterEach(() => vi.restoreAllMocks());
it("keeps adapter SQL, tokens, credentials and raw errors out of authentication logs", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const unsafe = {
    params: ["session-token", "private-password"],
    connectionString: "postgres://user:secret@host/db",
  };
  authLogger.log("error", "session-token", unsafe, new Error("private-password"));
  authLogger.log("warn", "private-user@example.com", unsafe);
  expect(error.mock.calls).toEqual([
    ["Authentication operation failed. Check service connectivity."],
  ]);
  expect(warn.mock.calls).toEqual([["Authentication configuration or operation needs attention."]]);
});
