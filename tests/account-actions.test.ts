import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  db: vi.fn(),
  save: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("@/server/auth/session", () => ({ getVerifiedSession: mocks.session }));
vi.mock("@/server/db/client", () => ({ getDb: mocks.db }));
vi.mock("@/modules/account/data/account-repository", () => ({
  accountRepository: () => ({ save: mocks.save }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));

import { saveAccount } from "@/modules/account/data/account-actions";

describe("account action authorization", () => {
  beforeEach(() => vi.resetAllMocks());
  it("rejects anonymous requests before reading the database", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await saveAccount({ name: "Writer", spellcheck: true, editorWidth: "wide" })).ok).toBe(
      false,
    );
    expect(mocks.db).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("rejects a supplied user ID and saves valid data only for the session user", async () => {
    mocks.session.mockResolvedValue({ user: { id: "authenticated-user" } });
    const values = { name: "Writer", spellcheck: true, editorWidth: "wide" };
    expect((await saveAccount({ ...values, userId: "someone-else" })).ok).toBe(false);
    expect(mocks.save).not.toHaveBeenCalled();
    expect(await saveAccount(values)).toEqual({ ok: true });
    expect(mocks.save).toHaveBeenCalledWith("authenticated-user", values);
  });
});
