import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ cookie: vi.fn(), session: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));
vi.mock("better-auth/cookies", () => ({ getSessionCookie: mocks.cookie }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/server/auth/auth", () => ({ getAuth: () => ({ api: { getSession: mocks.session } }) }));
import { getVerifiedSession, requireSession } from "@/server/auth/session";

describe("protected-page and API verification boundary", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.cookie.mockReturnValue("present");
  });
  it("rejects a valid legacy session whose database user is unverified", async () => {
    mocks.session.mockResolvedValue({ user: { id: "legacy", emailVerified: false } });
    expect(await getVerifiedSession()).toBeNull();
    await expect(requireSession("/settings")).rejects.toThrow(
      "REDIRECT:/verify-email?next=%2Fsettings",
    );
  });
  it("allows a verified database session and preserves its account identity", async () => {
    const session = { user: { id: "verified", emailVerified: true } };
    mocks.session.mockResolvedValue(session);
    expect(await getVerifiedSession()).toBe(session);
    expect(await requireSession()).toBe(session);
  });
  it("does not authorize a forged or expired session cookie", async () => {
    mocks.session.mockResolvedValue(null);
    expect(await getVerifiedSession()).toBeNull();
    await expect(requireSession("/articles")).rejects.toThrow("REDIRECT:/login?next=%2Farticles");
  });
  it("redirects anonymous pages before querying authentication storage", async () => {
    mocks.cookie.mockReturnValue(null);
    await expect(requireSession("/settings")).rejects.toThrow("REDIRECT:/login?next=%2Fsettings");
    expect(mocks.session).not.toHaveBeenCalled();
  });
});
