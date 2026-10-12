import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, afterAll, describe, it, expect, vi } from "vitest";
import { articleService } from "@/modules/articles/data/article-service";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { sharingService } from "@/modules/sharing/data/sharing-service";
import { notificationService } from "@/modules/notifications/data/notification-service";
import { resolveArticleAccess } from "@/modules/sharing/data/article-access";
import { deliverInvitation } from "@/modules/sharing/data/delivery-service";
import { sharingHttp } from "@/modules/sharing/data/sharing-http";
import { backfillLegacyVerification } from "@/modules/auth/data/legacy-verification";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { invitationEmail } from "@/modules/sharing/data/invitation-email";
import { articleShares, emailDeliveries, notifications } from "@/server/db/schema";
import { user, rateLimit } from "@/server/db/auth-schema";

describe("Sharing permissions through committed migrations", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const config = () => ({
    origin: "https://livedocs.test",
    from: "LiveDocs <no-reply@example.com>",
  });
  const sharing = (id = "owner") => sharingService(db, id, config);
  const article = (id = "owner") => articleService(db, id);
  let id: string;
  async function invite(email = "viewer@example.com", role: "Viewer" | "Editor" = "Viewer") {
    return sharing().invite(id, { revision: (await sharing().state(id)).revision, email, role });
  }
  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
  });
  beforeEach(async () => {
    await db.delete(user);
    await db.delete(rateLimit);
    await db.insert(user).values(
      ["owner", "viewer", "editor", "stranger", "new"].map((id) => ({
        id,
        name: id,
        email: `${id}@example.com`,
        emailVerified: id !== "new",
      })),
    );
    id = (await article().create({ title: "A private article" })).id;
  });
  afterAll(() => postgres.close());

  it("bounds authenticated requests independently of provider-message limits", async () => {
    for (let n = 0; n < 60; n++) await reserveSharingRequest(db, "owner", "claim", 100000);
    await expect(reserveSharingRequest(db, "owner", "claim", 100000)).rejects.toMatchObject({
      status: 429,
    });
    await reserveSharingRequest(db, "viewer", "claim", 100000);
    await reserveSharingRequest(db, "owner", "notifications", 100000);
    await reserveSharingRequest(db, "owner", "claim", 160001);
    expect(
      (await db.select().from(rateLimit)).every((row) => row.key.startsWith("sharing-http:")),
    ).toBe(true);
  });
  it("escapes invitation content and uses no document body or private profile data", () => {
    const message = invitationEmail({
      name: '<script>alert("owner")</script>',
      title: "<img src=x>",
      role: "Viewer",
      shareId: crypto.randomUUID(),
      origin: config().origin,
      from: config().from,
      pending: true,
      expiresAt: new Date("2026-10-20T00:00:00Z"),
    });
    expect(message.html).not.toContain("<script>");
    expect(message.html).not.toContain("<img src=x>");
    expect(message.html).toContain("&lt;script&gt;");
    expect(message.text).toContain("Verify your account email");
    expect(message.html).toContain("Open invitation");
  });

  it("keeps every legacy article private with unchanged content and separate revisions", async () => {
    const original = await article().detail(id);
    await expect(articleReaderService(db, null, true).read(id)).rejects.toMatchObject({
      status: 404,
    });
    await sharing().policy(id, { revision: 1, publicViewEnabled: true });
    expect(await article().detail(id)).toEqual(original);
    expect((await sharing().state(id)).revision).toBe(2);
    await expect(
      sharing().policy(id, { revision: 1, allowViewerDownloads: true }),
    ).rejects.toMatchObject({ status: 409 });
  });
  it("resolves the role matrix across reads, edits, deletion, management and downloads", async () => {
    await invite();
    await invite("editor@example.com", "Editor");
    expect((await article("viewer").detail(id)).access).toMatchObject({
      role: "Viewer",
      canEdit: false,
      canDownload: false,
    });
    expect((await article("editor").detail(id)).access).toMatchObject({
      role: "Editor",
      canEdit: true,
      canDelete: false,
    });
    expect((await article("editor").detail(id)).ownerName).toBe("owner");
    await expect(article("viewer").update(id, { revision: 1, title: "No" })).rejects.toMatchObject({
      status: 403,
    });
    for (const who of ["viewer", "editor"]) {
      await expect(article(who).delete(id)).rejects.toMatchObject({ status: 403 });
      await expect(sharing(who).state(id)).rejects.toMatchObject({ status: 403 });
      await expect(
        sharing(who).policy(id, { revision: 3, publicViewEnabled: true }),
      ).rejects.toMatchObject({ status: 403 });
      await expect(
        sharing(who).invite(id, { revision: 3, email: "other@example.com", role: "Editor" }),
      ).rejects.toMatchObject({ status: 403 });
    }
    await expect(article("stranger").detail(id)).rejects.toMatchObject({ status: 404 });
    await expect(articleReaderService(db, "viewer").download(id)).rejects.toMatchObject({
      status: 403,
    });
    expect(
      (await articleReaderService(db, "editor").download(id)).headers.get("content-type"),
    ).toContain("text/plain");
    const saved = await article("editor").update(id, { revision: 1, title: "Shared edit" });
    expect(saved.revision).toBe(2);
    expect((await article().detail(id)).title).toBe("Shared edit");
  });
  it("lists All/Mine/Shared and literal search without public-only rows or duplicate grants", async () => {
    await invite();
    const mine = await article("viewer").create({ title: "My article" });
    await article().update(id, {
      revision: 1,
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "literal_100%" }] }],
      },
    });
    expect((await article("viewer").list({})).total).toBe(2);
    expect((await article("viewer").list({ scope: "mine" })).items.map((r) => r.id)).toEqual([
      mine.id,
    ]);
    const shared = await article("viewer").list({ scope: "shared", q: "literal_100%", page: 100 });
    expect(shared).toMatchObject({ total: 1, ownedTotal: 1, page: 1 });
    expect(shared.items[0]).toMatchObject({ id, mine: false, role: "Viewer" });
    await sharing().policy(id, { revision: 2, publicViewEnabled: true });
    expect((await article("stranger").list({})).items).toEqual([]);
    await expect(article("stranger").detail(id)).rejects.toMatchObject({ status: 404 });
  });
  it("claims pending grants only for the current verified identity, once", async () => {
    const pending = await invite("new@example.com", "Editor");
    expect((await sharing().state(id)).shares[0].state).toBe("pending");
    await expect(sharing("new").claim()).rejects.toMatchObject({ status: 403 });
    expect(await sharing("stranger").claim()).toEqual({ claimed: 0 });
    expect(await sharing("viewer").invitation(pending.shareId)).toEqual({ state: "wrong_account" });
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, "new"));
    expect(await sharing("new").claim()).toEqual({ claimed: 1 });
    expect(await sharing("new").claim()).toEqual({ claimed: 0 });
    expect(await sharing("new").invitation(pending.shareId)).toEqual({
      state: "available",
      articleId: id,
    });
    expect((await article("new").detail(id)).access.role).toBe("Editor");
    expect((await notificationService(db, "new").list(1)).items).toHaveLength(1);
  });
  it("expires and revokes invitations without allowing their URL or stale delivery to grant access", async () => {
    const event = await invite("new@example.com");
    await db
      .update(articleShares)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(articleShares.id, event.shareId));
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, "new"));
    expect(await sharing("new").claim()).toEqual({ claimed: 0 });
    expect(await sharing("new").invitation(event.shareId)).toEqual({ state: "unavailable" });
    await db
      .update(articleShares)
      .set({ updatedAt: new Date(Date.now() - 120000) })
      .where(eq(articleShares.id, event.shareId));
    await db.delete(rateLimit);
    const reissue = await sharing().resend(id, event.shareId, { revision: 2 });
    const send = vi.fn(async () => ({ state: "accepted" as const }));
    await deliverInvitation(db, event.deliveryId!, send);
    expect(send).not.toHaveBeenCalled();
    expect(reissue.deliveryId).not.toBe(event.deliveryId);
    await sharing().revoke(id, event.shareId, { revision: 3 });
    expect(await sharing("new").claim()).toEqual({ claimed: 0 });
    await deliverInvitation(db, reissue.deliveryId!, send);
    expect(send).not.toHaveBeenCalled();
  });
  it("deduplicates invitations, normalizes emails and rejects owner/self/unsafe input", async () => {
    const first = await invite(" VIEWER@EXAMPLE.COM ");
    expect(await invite()).toEqual({ deliveryId: null, shareId: first.shareId });
    expect((await sharing().state(id)).revision).toBe(2);
    expect(await db.select().from(emailDeliveries)).toHaveLength(1);
    expect((await notificationService(db, "viewer").list(1)).items).toHaveLength(1);
    await expect(invite("owner@example.com")).rejects.toMatchObject({ code: "SELF_INVITE" });
    await expect(
      sharing().invite(id, { revision: 2, email: "another@example.com", role: "Owner" }),
    ).rejects.toThrow();
    await expect(
      sharing().invite(id, {
        revision: 2,
        email: "another@example.com",
        role: "Editor",
        ownerId: "stranger",
      }),
    ).rejects.toThrow();
  });
  it("notifies role changes and redacts titles after revocation; only recipients mark their notifications read", async () => {
    const grant = await invite("viewer@example.com", "Editor");
    await sharing().changeRole(id, grant.shareId, { revision: 2, role: "Viewer" });
    expect((await article("viewer").detail(id)).access.canEdit).toBe(false);
    const inbox = notificationService(db, "viewer");
    const items = (await inbox.list(1)).items;
    expect(items).toHaveLength(2);
    await expect(notificationService(db, "stranger").markRead(items[0].id)).rejects.toMatchObject({
      status: 404,
    });
    await inbox.markRead(items[0].id);
    await inbox.markRead(items[0].id);
    expect((await inbox.list(1)).unread).toBe(1);
    await sharing().revoke(id, grant.shareId, { revision: 3 });
    expect((await inbox.list(1)).items.every((n) => n.title === null && n.role === null)).toBe(
      true,
    );
    await expect(
      article("viewer").update(id, { revision: 1, title: "After revoke" }),
    ).rejects.toMatchObject({ status: 404 });
    expect((await article().detail(id)).revision).toBe(1);
  });
  it("supports public Insights data and saved TXT while filtering private metadata and enforcing the download flag", async () => {
    await sharing().policy(id, { revision: 1, publicViewEnabled: true });
    const reader = articleReaderService(db, null, true);
    const result = await reader.read(id);
    expect(Object.keys(result).sort()).toEqual(
      ["id", "title", "content", "ownerName", "createdAt", "updatedAt", "canDownload"].sort(),
    );
    await expect(reader.download(id)).rejects.toMatchObject({ status: 403 });
    await sharing().policy(id, { revision: 2, allowViewerDownloads: true });
    await article().update(id, { revision: 1, title: "Unsafe / title\r\n.txt" });
    const download = await reader.download(id);
    expect(download.headers.get("content-disposition")).not.toMatch(/[\r\n/]/);
    expect(download.headers.get("cache-control")).toContain("no-store");
    expect(await download.text()).toContain("Unsafe / title");
    await sharing().policy(id, { revision: 3, allowViewerDownloads: false });
    expect((await reader.read(id)).canDownload).toBe(false);
    await expect(reader.download(id)).rejects.toMatchObject({ status: 403 });
    await sharing().policy(id, { revision: 4, publicViewEnabled: false });
    await expect(reader.read(id)).rejects.toMatchObject({ status: 404 });
    await sharing().policy(id, { revision: 5, publicViewEnabled: true });
    expect((await reader.read(id)).id).toBe(id);
  });
  it("retains access when mail fails and leases concurrent delivery with immutable deduplicated retries", async () => {
    const event = await invite();
    const send = vi.fn(async () => ({ state: "unknown" as const }));
    const now = new Date();
    await Promise.all([
      deliverInvitation(db, event.deliveryId!, send, now),
      deliverInvitation(db, event.deliveryId!, send, now),
    ]);
    expect(send).toHaveBeenCalledTimes(1);
    expect((await article("viewer").detail(id)).access.role).toBe("Viewer");
    const retry = await sharing().resend(id, event.shareId, { revision: 2 });
    expect(retry.deliveryId).toBe(event.deliveryId);
    await deliverInvitation(db, event.deliveryId!, send, new Date(now.getTime() + 61000));
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
    await deliverInvitation(db, event.deliveryId!, send, new Date(now.getTime() + 24 * 3600000));
    expect(send).toHaveBeenCalledTimes(2);
    expect((await sharing().state(id)).shares[0].delivery).toBe("unknown");
  });
  it("does not resend an accepted delivery and persists definite failures truthfully", async () => {
    const event = await invite();
    const send = vi.fn(async () => ({ state: "accepted" as const, providerId: "provider" }));
    await deliverInvitation(db, event.deliveryId!, send);
    await deliverInvitation(db, event.deliveryId!, send, new Date(Date.now() + 120000));
    expect(send).toHaveBeenCalledTimes(1);
    expect((await sharing().state(id)).shares[0].delivery).toBe("accepted");
    const second = await invite("editor@example.com");
    await deliverInvitation(db, second.deliveryId!, async () => ({ state: "failed" }));
    expect((await sharing().state(id)).shares.find((s) => s.id === second.shareId)?.delivery).toBe(
      "failed",
    );
  });
  it("rolls back grant and notification creation when mail configuration or shared quotas reject the request", async () => {
    const missing = sharingService(db, "owner", () => {
      throw new Error("Missing configuration");
    });
    await expect(
      missing.invite(id, { revision: 1, email: "viewer@example.com", role: "Viewer" }),
    ).rejects.toThrow();
    expect(await db.select().from(articleShares)).toHaveLength(0);
    await db.insert(rateLimit).values({
      id: "full-budget",
      key: `auth-mail:day:${new Date().toISOString().slice(0, 10)}`,
      count: 80,
      lastRequest: Date.now(),
    });
    await expect(invite()).rejects.toMatchObject({ status: 429 });
    expect(await db.select().from(articleShares)).toHaveLength(0);
    expect(await db.select().from(notifications)).toHaveLength(0);
    expect((await sharing().state(id)).revision).toBe(1);
  });
  it("enforces ten recipients and owner daily limits atomically", async () => {
    for (let n = 0; n < 10; n++) await invite(`person${n}@example.com`);
    await expect(invite("overflow@example.com")).rejects.toMatchObject({ code: "RECIPIENT_LIMIT" });
    const first = (await sharing().state(id)).shares[0];
    await sharing().revoke(id, first.id, { revision: 11 });
    await invite("replacement@example.com");
    const ownerKey = `auth-mail:invitation-owner:owner:${new Date().toISOString().slice(0, 10)}`;
    await db.update(rateLimit).set({ count: 20 }).where(eq(rateLimit.key, ownerKey));
    const another = await article().create({ title: "Quota test" });
    await expect(
      sharing().invite(another.id, { revision: 1, email: "next@example.com", role: "Viewer" }),
    ).rejects.toMatchObject({ status: 429 });
  });
  it("orders save/revoke and claim/revoke races without resurrecting access", async () => {
    const grant = await invite("editor@example.com", "Editor");
    const results = await Promise.allSettled([
      article("editor").update(id, { revision: 1, title: "Racing save" }),
      sharing().revoke(id, grant.shareId, { revision: 2 }),
    ]);
    expect(results[1].status).toBe("fulfilled");
    await expect(
      article("editor").update(id, { revision: 2, title: "Late save" }),
    ).rejects.toMatchObject({ status: 404 });
    const pending = await invite("new@example.com");
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, "new"));
    await Promise.all([
      sharing("new").claim(),
      sharing()
        .revoke(id, pending.shareId, { revision: 4 })
        .catch(async (error) => {
          if (error.status !== 409) throw error;
          await sharing().revoke(id, pending.shareId, {
            revision: (await sharing().state(id)).revision,
          });
        }),
    ]);
    await expect(article("new").detail(id)).rejects.toMatchObject({ status: 404 });
  });
  it("keeps stale shared saves at 409 while independently rejecting stale policy changes", async () => {
    await invite("editor@example.com", "Editor");
    const results = await Promise.allSettled([
      article().update(id, { revision: 1, title: "Owner" }),
      article("editor").update(id, { revision: 1, title: "Editor" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { status: 409 } });
    expect((await sharing().state(id)).revision).toBe(2);
    await expect(
      sharing().policy(id, { revision: 1, publicViewEnabled: true }),
    ).rejects.toMatchObject({ status: 409 });
  });
  it("only backfills reviewed legacy IDs before a frozen cutoff, and repeats without effect", async () => {
    await db.insert(user).values([
      {
        id: "legacy",
        name: "Legacy",
        email: "legacy@example.com",
        createdAt: new Date("2026-10-03T00:00:00Z"),
      },
      {
        id: "excluded",
        name: "Excluded",
        email: "excluded@example.com",
        createdAt: new Date("2026-10-03T00:00:00Z"),
      },
      {
        id: "newer",
        name: "Newer",
        email: "newer@example.com",
        createdAt: new Date("2026-10-12T00:00:00Z"),
      },
    ]);
    const manifest = {
      target: "test-db",
      cutoff: "2026-10-11T00:00:00Z",
      ids: ["legacy", "newer"],
    };
    expect(await backfillLegacyVerification(db, manifest)).toEqual([{ id: "legacy" }]);
    expect(await backfillLegacyVerification(db, manifest)).toEqual([]);
    const rows = await db.select().from(user);
    expect(rows.find((r) => r.id === "newer")?.emailVerified).toBe(false);
    expect(rows.find((r) => r.id === "excluded")?.emailVerified).toBe(false);
    expect((await article().detail(id)).revision).toBe(1);
  });
  it("cascades article deletion into grants, notification and delivery records", async () => {
    await invite();
    await article().delete(id);
    expect(await db.select().from(articleShares)).toHaveLength(0);
    expect(await db.select().from(notifications)).toHaveLength(0);
    expect(await db.select().from(emailDeliveries)).toHaveLength(0);
  });
  it("denies public mutations, unverified transport, cross-origin writes and oversized sharing bodies", async () => {
    let actor: string | null = "owner";
    const handle = sharingHttp({
      origin: () => config().origin,
      session: async () => (actor ? { user: { id: actor } } : null),
      sharing: (id) => sharing(id),
      notifications: (id) => notificationService(db, id),
      reader: (id, pub) => articleReaderService(db, id, pub),
      access: async (who, id) => (await resolveArticleAccess(db, id, who)).access,
      deliver: async () => {},
    });
    const request = (method: string, body?: string, origin = config().origin) =>
      new Request(`${config().origin}/api/test`, {
        method,
        headers: { Origin: origin, "Content-Type": "application/json" },
        ...(body ? { body } : {}),
      });
    expect((await handle(request("POST", "{}"), "public", id)).status).toBe(405);
    expect(
      (
        await handle(
          request(
            "PATCH",
            JSON.stringify({ revision: 1, publicViewEnabled: true }),
            "https://evil.test",
          ),
          "sharing",
          id,
        )
      ).status,
    ).toBe(403);
    expect((await handle(request("POST", "x".repeat(300000)), "shares", id)).status).toBe(413);
    actor = null;
    expect((await handle(request("POST"), "claim")).status).toBe(401);
    expect((await handle(request("GET"), "public", id)).status).toBe(404);
    actor = "owner";
    await sharing().policy(id, { revision: 1, publicViewEnabled: true });
    const response = await handle(request("GET"), "public", id);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect((await handle(request("GET"), "public-download", id)).status).toBe(403);
  });
});
