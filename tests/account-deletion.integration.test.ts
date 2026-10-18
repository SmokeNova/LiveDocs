import { createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { accountDeletion } from "@/modules/account/data/account-deletion";
import { articleService } from "@/modules/articles/data/article-service";
import { createAuth } from "@/modules/auth/data/auth-config";
import type { AuthEmailSender } from "@/modules/auth/types";
import type { RoomEvent } from "@/modules/collaboration/types";
import {
  articleDocuments,
  articleImages,
  articles,
  articleShares,
  notifications,
  userProfile,
} from "@/server/db/schema";
import { account, rateLimit, session, user, verification } from "@/server/db/auth-schema";

const origin = "http://localhost:3000";
const password = "a long test passphrase";
const day = 86_400_000;

/** Records what deletion asks of Liveblocks and Cloudinary; `failRestrict` simulates an outage. */
function fakeServices() {
  const calls: string[] = [];
  const state = { failRestrict: false };
  return {
    calls,
    state,
    deps: {
      rooms: {
        async restrict(articleId: string, userId: string, access: "read" | null) {
          if (state.failRestrict) throw new Error("Liveblocks is unavailable");
          calls.push(`restrict:${articleId}:${userId}:${access}`);
        },
        async announce(articleId: string, event: RoomEvent) {
          calls.push(`announce:${articleId}:${event.type}`);
        },
      },
      removeArticle: async (articleId: string) => {
        calls.push(`remove:${articleId}`);
      },
    },
  };
}

describe("Account deletion through committed migrations", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  let fake = fakeServices();
  const deletion = () => accountDeletion(db, fake.deps);

  async function create(ownerId: string, title: string, collaborative = false) {
    const { id } = await articleService(db, ownerId).create({ title });
    if (collaborative)
      await db.update(articles).set({ documentMode: "collaborative" }).where(eq(articles.id, id));
    return id;
  }
  async function share(
    articleId: string,
    email: string,
    recipientId: string | null,
    state: "pending" | "active" | "revoked",
    role: "Viewer" | "Editor" = "Editor",
  ) {
    const [row] = await db
      .insert(articleShares)
      .values({
        articleId,
        email,
        recipientId,
        inviterId: "owner",
        role,
        state,
        expiresAt: new Date(Date.now() + day),
      })
      .returning();
    return row;
  }
  const sharingRevision = async (id: string) =>
    (await db.select().from(articles).where(eq(articles.id, id)))[0].sharingRevision;

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
  });
  beforeEach(async () => {
    await db.delete(user);
    await db.delete(verification);
    await db.delete(rateLimit);
    await db.insert(user).values(
      ["leaver", "owner", "friend"].map((id) => ({
        id,
        name: id,
        email: `${id}@example.com`,
        emailVerified: true,
      })),
    );
    fake = fakeServices();
  });
  afterAll(() => postgres.close());

  it("deletes the account's articles with everything in them, then their rooms and images", async () => {
    const live = await create("leaver", "Live", true);
    const local = await create("leaver", "Local");
    const friendShare = await share(live, "friend@example.com", "friend", "active");
    await db.insert(notifications).values({
      recipientId: "friend",
      articleId: live,
      shareId: friendShare.id,
      kind: "access_granted",
      eventKey: "friend-granted",
    });
    await db.insert(articleImages).values({ articleId: live, uploadedBy: "friend" });

    expect(await deletion().deleteData("leaver")).toEqual({ articles: 2 });

    const ids = [live, local];
    expect(await db.select().from(articles).where(inArray(articles.id, ids))).toHaveLength(0);
    expect(
      await db.select().from(articleDocuments).where(inArray(articleDocuments.articleId, ids)),
    ).toHaveLength(0);
    expect(await db.select().from(articleShares)).toHaveLength(0);
    expect(await db.select().from(notifications)).toHaveLength(0);
    expect(await db.select().from(articleImages)).toHaveLength(0);
    expect(fake.calls.sort()).toEqual([`remove:${live}`, `remove:${local}`].sort());
    // The collaborator's own account is untouched.
    expect(await db.select().from(user).where(eq(user.id, "friend"))).toHaveLength(1);
  });

  it("takes their access off other people's articles and leaves those articles alone", async () => {
    const live = await create("owner", "Shared live", true);
    const local = await create("owner", "Shared local");
    const ended = await create("owner", "Access ended");
    const untouched = await create("owner", "Not shared with them");
    const access = await share(live, "leaver@example.com", "leaver", "active");
    await share(live, "friend@example.com", "friend", "active", "Viewer");
    await share(local, "leaver@example.com", null, "pending");
    await share(ended, "leaver@example.com", "leaver", "revoked");
    await db.insert(notifications).values({
      recipientId: "leaver",
      articleId: live,
      shareId: access.id,
      kind: "access_granted",
      eventKey: "leaver-granted",
    });
    // An image they added to someone else's article is part of that document now.
    await db.insert(articleImages).values({ articleId: live, uploadedBy: "leaver" });
    const before = {
      live: await sharingRevision(live),
      untouched: await sharingRevision(untouched),
    };

    expect(await deletion().deleteData("leaver")).toEqual({ articles: 0 });

    expect(await db.select().from(articles).where(eq(articles.ownerId, "owner"))).toHaveLength(4);
    const remaining = await db.select().from(articleShares);
    expect(remaining.map((row) => row.recipientId)).toEqual(["friend"]);
    expect(await db.select().from(notifications)).toHaveLength(0);
    expect(await sharingRevision(live)).toBe(before.live + 1);
    expect(await sharingRevision(untouched)).toBe(before.untouched);
    // Only the live article they could open needs its room narrowed; it hears about it after.
    expect(fake.calls).toEqual([`restrict:${live}:leaver:null`, `announce:${live}:access`]);
    expect(await db.select().from(articleImages)).toHaveLength(1);
    await db.delete(user).where(eq(user.id, "leaver"));
    const [image] = await db.select().from(articleImages);
    expect(image.uploadedBy).toBeNull();
  });

  it("clears the account's verification codes and request windows, and nobody else's", async () => {
    const now = new Date(Date.now() + day);
    await db.insert(verification).values([
      {
        id: "v1",
        identifier: "email-verification-otp-leaver@example.com",
        value: "x",
        expiresAt: now,
      },
      { id: "v2", identifier: "reset-password:token", value: "leaver", expiresAt: now },
      {
        id: "v3",
        identifier: "email-verification-otp-friend@example.com",
        value: "y",
        expiresAt: now,
      },
    ]);
    const hash = (id: string) => createHash("sha256").update(id).digest("hex");
    await db
      .insert(rateLimit)
      .values(
        [
          `sharing-http:${hash("leaver")}:sharing`,
          "auth-mail:invitation-owner:leaver:2026-10-18",
          `sharing-http:${hash("friend")}:sharing`,
          "auth-mail:day:2026-10-18",
        ].map((key, index) => ({ id: `r${index}`, key, count: 1, lastRequest: Date.now() })),
      );

    await deletion().deleteData("leaver");

    expect((await db.select().from(verification)).map((row) => row.id)).toEqual(["v3"]);
    expect((await db.select().from(rateLimit)).map((row) => row.id).sort()).toEqual(["r2", "r3"]);
  });

  it("changes nothing when the live room can't be narrowed", async () => {
    const own = await create("leaver", "Mine");
    const live = await create("owner", "Shared live", true);
    await share(live, "leaver@example.com", "leaver", "active");
    fake.state.failRestrict = true;

    await expect(deletion().deleteData("leaver")).rejects.toThrow("Liveblocks is unavailable");

    expect(await db.select().from(articles).where(eq(articles.id, own))).toHaveLength(1);
    expect(await db.select().from(articleShares)).toHaveLength(1);
    expect(fake.calls).toEqual([]);
  });

  it("can run again, and does nothing for an account that no longer exists", async () => {
    await create("leaver", "Mine");
    await deletion().deleteData("leaver");
    expect(await deletion().deleteData("leaver")).toEqual({ articles: 0 });
    expect(await deletion().deleteData("nobody")).toEqual({ articles: 0 });
  });
});

describe("Deleting an account through Better Auth", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const codes = new Map<string, string>();
  const mail: AuthEmailSender = {
    reserveRequest: async () => {},
    sendVerificationOtp: async (email, otp) => {
      codes.set(email, otp);
    },
    sendPasswordReset: async () => {},
  };
  const fake = fakeServices();
  const auth = createAuth(
    db,
    {
      BETTER_AUTH_URL: origin,
      BETTER_AUTH_SECRET: "a-test-only-secret-that-is-long-enough-for-auth",
    },
    mail,
    undefined,
    undefined,
    (userId) => accountDeletion(db, fake.deps).deleteData(userId),
  );
  let cookie = "";
  let userId = "";
  let ip = 10;

  /** Each call gets its own address unless one is given, so the 5-a-minute limit stays out of the way. */
  async function request(path: string, body?: unknown, from = `198.51.100.${ip++}`) {
    const headers: Record<string, string> = { origin, "x-forwarded-for": from };
    if (body) headers["content-type"] = "application/json";
    if (cookie) headers.cookie = cookie;
    return auth.handler(
      new Request(`${origin}/api/auth${path}`, {
        method: body ? "POST" : "GET",
        headers,
        body: body ? JSON.stringify(body) : undefined,
      }),
    );
  }
  const exists = async () => (await db.select().from(user).where(eq(user.id, userId))).length > 0;

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const signup = await request("/sign-up/email", {
      name: "Leaving Writer",
      email: "leaving@example.com",
      password,
    });
    userId = (await signup.json()).user.id;
    const verified = await request("/email-otp/verify-email", {
      email: "leaving@example.com",
      otp: codes.get("leaving@example.com"),
    });
    cookie = verified.headers.get("set-cookie")!.split(";")[0];
    await articleService(db, userId).create({ title: "Mine" });
  });
  afterAll(() => postgres.close());

  it("requires the password, even with a fresh session", async () => {
    const response = await request("/delete-user", {});
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("PASSWORD_REQUIRED");
    expect(await exists()).toBe(true);
  });

  it("refuses emailed-link deletion", async () => {
    const withToken = await request("/delete-user", { password, token: "abc" });
    expect(withToken.status).toBe(400);
    expect((await withToken.json()).code).toBe("INVALID_DELETE_REQUEST");
    const callback = await request("/delete-user/callback?token=abc");
    expect(callback.status).toBe(404);
    expect(await exists()).toBe(true);
  });

  it("refuses a wrong password and limits attempts", async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      const response = await request(
        "/delete-user",
        { password: "not the password" },
        "203.0.113.9",
      );
      statuses.push(response.status);
      if (attempt === 0) expect((await response.json()).code).toBe("INVALID_PASSWORD");
    }
    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
    expect(await exists()).toBe(true);
    expect(fake.calls).toEqual([]);
  });

  it("keeps the account when its data can't be removed", async () => {
    const live = await articleService(db, userId).create({ title: "Other" });
    await db.insert(user).values({
      id: "owner",
      name: "Owner",
      email: "owner@example.com",
      emailVerified: true,
    });
    const shared = await articleService(db, "owner").create({ title: "Shared" });
    await db
      .update(articles)
      .set({ documentMode: "collaborative" })
      .where(eq(articles.id, shared.id));
    await db.insert(articleShares).values({
      articleId: shared.id,
      email: "leaving@example.com",
      recipientId: userId,
      inviterId: "owner",
      role: "Editor",
      state: "active",
      expiresAt: new Date(Date.now() + day),
    });
    fake.state.failRestrict = true;

    const response = await request("/delete-user", { password });

    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe("ACCOUNT_DELETION_FAILED");
    expect(await exists()).toBe(true);
    expect(await db.select().from(articles).where(eq(articles.id, live.id))).toHaveLength(1);
    fake.state.failRestrict = false;
  });

  it("deletes everything with the right password and signs out", async () => {
    const owned = (await db.select().from(articles).where(eq(articles.ownerId, userId))).map(
      (row) => row.id,
    );
    expect(owned).toHaveLength(2);

    const response = await request("/delete-user", { password });

    expect(response.status).toBe(200);
    const cleared = response.headers.get("set-cookie") ?? "";
    expect(cleared).toContain("livedocs.session_token=;");
    expect(cleared.toLowerCase()).toContain("max-age=0");
    expect(await exists()).toBe(false);
    expect(await db.select().from(session).where(eq(session.userId, userId))).toHaveLength(0);
    expect(await db.select().from(account).where(eq(account.userId, userId))).toHaveLength(0);
    expect(await db.select().from(userProfile).where(eq(userProfile.userId, userId))).toHaveLength(
      0,
    );
    expect(await db.select().from(articles).where(eq(articles.ownerId, userId))).toHaveLength(0);
    expect(await db.select().from(articleShares)).toHaveLength(0);
    expect(fake.calls.filter((call) => call.startsWith("remove:")).sort()).toEqual(
      owned.map((id) => `remove:${id}`).sort(),
    );
    // The old cookie no longer resolves to anyone.
    const after = await request("/get-session");
    expect(await after.json()).toBeNull();
    // The other person's article is still there.
    expect(await db.select().from(articles).where(eq(articles.ownerId, "owner"))).toHaveLength(1);
  });
});
