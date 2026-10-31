import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, afterAll, describe, it, expect } from "vitest";
import { articleService } from "@/modules/articles/data/article-service";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { articleRepository } from "@/modules/articles/data/article-repository";
import {
  claimInvitations,
  invitationContext,
  sharingService,
  type InvitationMail,
} from "@/modules/sharing/data/sharing-service";
import { roomAccess } from "@/modules/collaboration/data/room-access";
import { notificationService } from "@/modules/notifications/data/notification-service";
import { resolveArticleAccess } from "@/modules/sharing/data/article-access";
import { sharingHttp } from "@/modules/sharing/data/sharing-http";
import { backfillLegacyVerification } from "@/modules/auth/data/legacy-verification";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { invitationEmail } from "@/modules/sharing/data/invitation-email";
import { MAX_RECIPIENTS } from "@/modules/sharing/constants";
import { articleShares, notifications } from "@/server/db/schema";
import { user, rateLimit } from "@/server/db/auth-schema";

describe("Sharing permissions through committed migrations", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const origin = "https://livedocs.test";
  const sent: { to: string; subject: string; text: string; key: string }[] = [];
  let delivered = true;
  const mail: InvitationMail = {
    origin: () => origin,
    send: async (to, template, key) => {
      sent.push({ to, subject: template.subject, text: template.text, key });
      return delivered;
    },
  };
  // These articles never go live, so rooms are untouched; collaboration tests cover the mirror.
  const rooms = roomAccess({
    setAccess: async () => {},
    disconnectAll: async () => {},
    broadcast: async () => {},
  });
  const sharing = (id = "owner") => sharingService(db, id, mail, rooms);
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
    sent.length = 0;
    delivered = true;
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
    for (let n = 0; n < 60; n++) await reserveSharingRequest(db, "owner", "shares", 100000);
    await expect(reserveSharingRequest(db, "owner", "shares", 100000)).rejects.toMatchObject({
      status: 429,
    });
    await reserveSharingRequest(db, "viewer", "shares", 100000);
    await reserveSharingRequest(db, "owner", "notifications", 100000);
    await reserveSharingRequest(db, "owner", "shares", 160001);
    expect(
      (await db.select().from(rateLimit)).every((row) => row.key.startsWith("sharing-http:")),
    ).toBe(true);
  });
  it("escapes invitation content and links pending recipients to signup, others to the article", () => {
    const shareId = crypto.randomUUID();
    const articleId = crypto.randomUUID();
    const base = {
      inviterName: '<script>alert("owner")</script>',
      title: "<img src=x>",
      role: "Editor" as const,
      shareId,
      articleId,
      origin,
      expiresAt: new Date("2026-10-20T00:00:00Z"),
    };
    const pending = invitationEmail({ ...base, pending: true });
    expect(pending.html).not.toContain("<script>");
    expect(pending.html).not.toContain("<img src=x>");
    expect(pending.html).toContain("&lt;script&gt;");
    expect(pending.text).toContain(`${origin}/signup?invite=${shareId}`);
    expect(pending.text).toContain("October 20, 2026");
    expect(pending.text).toContain("invited you to edit");
    const active = invitationEmail({ ...base, pending: false });
    expect(active.text).toContain(`${origin}/articles/${articleId}`);
    expect(active.text).not.toContain("/signup");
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
    await expect(article("viewer").update(id, { title: "No" })).rejects.toMatchObject({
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
    const saved = await article("editor").update(id, { title: "Shared edit" });
    expect(saved.revision).toBe(2);
    expect((await article().detail(id)).title).toBe("Shared edit");
  });
  it("lists All/Mine/Shared and literal search without public-only rows or duplicate grants", async () => {
    await invite();
    const mine = await article("viewer").create({ title: "My article" });
    await articleRepository(db).updateDocument(
      id,
      {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "literal_100%" }] }],
      },
      "literal_100%",
    );
    expect((await article("viewer").list({})).total).toBe(2);
    expect((await article("viewer").list({ scope: "mine" })).items.map((r) => r.id)).toEqual([
      mine.id,
    ]);
    const shared = await article("viewer").list({ scope: "shared", q: "literal_100%", page: 100 });
    expect(shared).toMatchObject({ total: 1, ownedTotal: 1, page: 1 });
    expect(shared.items[0]).toMatchObject({ id, mine: false, role: "Viewer" });
    // People shows everyone else with access, owner first, without email addresses.
    expect(shared.items[0].collaborators.map((person) => person.id)).toEqual(["owner"]);
    expect(shared.items[0].collaborators[0]).not.toHaveProperty("email");
    const owned = (await article().list({})).items.find((row) => row.id === id)!;
    expect(owned.collaborators.map((person) => person.id)).toEqual(["viewer"]);
    expect((await article("viewer").list({ scope: "mine" })).items[0].collaborators).toEqual([]);
    await sharing().policy(id, { revision: 2, publicViewEnabled: true });
    expect((await article("stranger").list({})).items).toEqual([]);
    await expect(article("stranger").detail(id)).rejects.toMatchObject({ status: 404 });
  });
  it("claims pending grants only for the current verified identity, once", async () => {
    const pending = await invite("new@example.com", "Editor");
    expect((await sharing().state(id)).shares[0].state).toBe("pending");
    expect(sent[0].text).toContain(`/signup?invite=${pending.shareId}`);
    expect(await claimInvitations(db, "new")).toBe(0);
    expect(await claimInvitations(db, "stranger")).toBe(0);
    expect(await invitationContext(db, pending.shareId)).toMatchObject({
      email: "new@example.com",
      articleId: id,
      title: "A private article",
      inviterName: "owner",
      role: "Editor",
      accountExists: true,
    });
    expect(await invitationContext(db, "not-a-uuid")).toBeNull();
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, "new"));
    expect(await claimInvitations(db, "new")).toBe(1);
    expect(await claimInvitations(db, "new")).toBe(0);
    expect((await article("new").detail(id)).access.role).toBe("Editor");
    expect((await notificationService(db, "new").list(1)).items).toHaveLength(1);
  });
  it("links verified recipients straight to the article and activates them immediately", async () => {
    await invite("viewer@example.com");
    expect(sent[0]).toMatchObject({ to: "viewer@example.com" });
    expect(sent[0].text).toContain(`${origin}/articles/${id}`);
    expect(sent[0].subject).toContain("A private article");
    expect((await sharing().state(id)).shares[0]).toMatchObject({
      state: "active",
      name: "viewer",
      emailStatus: "sent",
    });
  });
  it("expires and revokes invitations; renewing re-checks whether the recipient has verified", async () => {
    const event = await invite("new@example.com");
    await db
      .update(articleShares)
      .set({ expiresAt: new Date(Date.now() - 1000), emailedAt: new Date(Date.now() - 120000) })
      .where(eq(articleShares.id, event.shareId));
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, "new"));
    expect(await claimInvitations(db, "new")).toBe(0);
    expect(await invitationContext(db, event.shareId)).toBeNull();
    expect((await sharing().state(id)).shares[0].state).toBe("expired");
    await db.delete(rateLimit);
    await sharing().resend(id, event.shareId, { revision: 2 });
    // The recipient verified while the invitation was expired, so renewing grants access directly.
    expect((await article("new").detail(id)).access.role).toBe("Viewer");
    expect(sent.at(-1)?.text).toContain(`/articles/${id}`);
    expect(new Set(sent.map((m) => m.key)).size).toBe(sent.length);
    await sharing().revoke(id, event.shareId, { revision: 3 });
    expect(await claimInvitations(db, "new")).toBe(0);
    await expect(article("new").detail(id)).rejects.toMatchObject({ status: 404 });
  });
  it("deduplicates invitations, normalizes emails, updates roles and rejects owner/self/unsafe input", async () => {
    const first = await invite(" VIEWER@EXAMPLE.COM ");
    expect(await invite()).toEqual({ shareId: first.shareId });
    expect((await sharing().state(id)).revision).toBe(2);
    expect(sent).toHaveLength(1);
    expect((await notificationService(db, "viewer").list(1)).items).toHaveLength(1);
    // Inviting an existing recipient with another role changes the role without another email.
    await invite("viewer@example.com", "Editor");
    expect((await article("viewer").detail(id)).access.role).toBe("Editor");
    expect(sent).toHaveLength(1);
    await expect(invite("owner@example.com")).rejects.toMatchObject({ code: "SELF_INVITE" });
    await expect(
      sharing().invite(id, { revision: 3, email: "another@example.com", role: "Owner" }),
    ).rejects.toThrow();
    await expect(
      sharing().invite(id, {
        revision: 3,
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
    expect(await notificationService(db, "stranger").markAllRead()).toBe(0);
    expect((await inbox.list(1)).unread).toBe(1);
    expect(await inbox.markAllRead()).toBe(1);
    expect(await inbox.markAllRead()).toBe(0);
    expect((await inbox.list(1)).unread).toBe(0);
    await sharing().revoke(id, grant.shareId, { revision: 3 });
    expect((await inbox.list(1)).items.every((n) => n.title === null && n.role === null)).toBe(
      true,
    );
    await expect(article("viewer").update(id, { title: "After revoke" })).rejects.toMatchObject({
      status: 404,
    });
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
    await article().update(id, { title: "Unsafe / title\r\n.txt" });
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
  it("retains access when mail fails and lets the owner resend after a cooldown", async () => {
    delivered = false;
    const event = await invite();
    expect((await article("viewer").detail(id)).access.role).toBe("Viewer");
    expect((await sharing().state(id)).shares[0].emailStatus).toBe("failed");
    await expect(sharing().resend(id, event.shareId, { revision: 2 })).rejects.toMatchObject({
      code: "RESEND_COOLDOWN",
    });
    await db
      .update(articleShares)
      .set({ emailedAt: new Date(Date.now() - 61000) })
      .where(eq(articleShares.id, event.shareId));
    await db.delete(rateLimit);
    delivered = true;
    await sharing().resend(id, event.shareId, { revision: 2 });
    expect((await sharing().state(id)).shares[0].emailStatus).toBe("sent");
    expect(sent).toHaveLength(2);
    expect(sent[0].key).not.toBe(sent[1].key);
  });
  it("records a provider exception as a failed email without losing access", async () => {
    const throwing = sharingService(
      db,
      "owner",
      {
        origin: () => origin,
        send: async () => {
          throw new Error("Provider timeout");
        },
      },
      rooms,
    );
    await throwing.invite(id, { revision: 1, email: "viewer@example.com", role: "Viewer" });
    expect((await sharing().state(id)).shares[0]).toMatchObject({
      state: "active",
      emailStatus: "failed",
    });
  });
  it("rolls back grant and notification creation when mail configuration or shared quotas reject the request", async () => {
    const missing = sharingService(
      db,
      "owner",
      {
        origin: () => {
          throw new Error("Missing configuration");
        },
        send: mail.send,
      },
      rooms,
    );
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
  it("enforces the recipient and owner daily limits atomically", async () => {
    for (let n = 0; n < MAX_RECIPIENTS; n++) await invite(`person${n}@example.com`);
    await expect(invite("overflow@example.com")).rejects.toMatchObject({ code: "RECIPIENT_LIMIT" });
    const first = (await sharing().state(id)).shares[0];
    await sharing().revoke(id, first.id, { revision: MAX_RECIPIENTS + 1 });
    await invite("replacement@example.com");
    const ownerKey = `auth-mail:invitation-owner:owner:${new Date().toISOString().slice(0, 10)}`;
    await db.update(rateLimit).set({ count: 20 }).where(eq(rateLimit.key, ownerKey));
    const another = await article().create({ title: "Quota test" });
    await expect(
      sharing().invite(another.id, { revision: 1, email: "next@example.com", role: "Viewer" }),
    ).rejects.toMatchObject({ status: 429 });
  });
  it("frees an expired invitation's spot and won't renew it once the article is full", async () => {
    const stale = await invite("stale@example.com");
    await db
      .update(articleShares)
      .set({ expiresAt: new Date(Date.now() - 1000), emailedAt: new Date(Date.now() - 120000) })
      .where(eq(articleShares.id, stale.shareId));
    for (let n = 0; n < MAX_RECIPIENTS; n++) await invite(`person${n}@example.com`);
    await expect(
      sharing().resend(id, stale.shareId, { revision: MAX_RECIPIENTS + 2 }),
    ).rejects.toMatchObject({ code: "RECIPIENT_LIMIT" });
  });
  it("orders save/revoke and claim/revoke races without resurrecting access", async () => {
    const grant = await invite("editor@example.com", "Editor");
    const results = await Promise.allSettled([
      article("editor").update(id, { title: "Racing save" }),
      sharing().revoke(id, grant.shareId, { revision: 2 }),
    ]);
    expect(results[1].status).toBe("fulfilled");
    await expect(article("editor").update(id, { title: "Late save" })).rejects.toMatchObject({
      status: 404,
    });
    const pending = await invite("new@example.com");
    await db.update(user).set({ emailVerified: true }).where(eq(user.id, "new"));
    await Promise.all([
      claimInvitations(db, "new"),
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
  it("lets simultaneous renames both land while still rejecting stale policy changes", async () => {
    await invite("editor@example.com", "Editor");
    const results = await Promise.allSettled([
      article().update(id, { title: "Owner" }),
      article("editor").update(id, { title: "Editor" }),
    ]);
    expect(results.every((r) => r.status === "fulfilled")).toBe(true);
    expect(["Owner", "Editor"]).toContain((await article().detail(id)).title);
    expect((await article().detail(id)).revision).toBe(3);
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
  it("cascades article deletion into grants and notifications", async () => {
    await invite();
    await article().delete(id);
    expect(await db.select().from(articleShares)).toHaveLength(0);
    expect(await db.select().from(notifications)).toHaveLength(0);
  });
  it("denies public mutations, unverified transport, cross-origin writes and oversized sharing bodies", async () => {
    let actor: string | null = "owner";
    const handle = sharingHttp({
      origin: () => origin,
      session: async () => (actor ? { user: { id: actor } } : null),
      sharing: (id) => sharing(id),
      notifications: (id) => notificationService(db, id),
      reader: (id, pub) => articleReaderService(db, id, pub),
      access: async (who, id) => (await resolveArticleAccess(db, id, who)).access,
    });
    const request = (method: string, body?: string, from = origin) =>
      new Request(`${origin}/api/test`, {
        method,
        headers: { Origin: from, "Content-Type": "application/json" },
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
    expect((await handle(request("GET"), "notifications")).status).toBe(401);
    expect((await handle(request("GET"), "public", id)).status).toBe(404);
    actor = "owner";
    await sharing().policy(id, { revision: 1, publicViewEnabled: true });
    const response = await handle(request("GET"), "public", id);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect((await handle(request("GET"), "public-download", id)).status).toBe(403);
    await sharing().policy(id, { revision: 2, allowViewerDownloads: true });
    const download = (format: string) =>
      handle(new Request(`${origin}/api/test?format=${format}`), "public-download", id);
    const txt = await handle(request("GET"), "public-download", id);
    expect(txt.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(txt.headers.get("content-disposition")).toBe(
      `attachment; filename="A private article.txt"; filename*=UTF-8''A%20private%20article.txt`,
    );
    const md = await download("md");
    expect(md.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(md.headers.get("content-disposition")).toMatch(
      /\.md"; filename\*=UTF-8''A%20private%20article\.md$/,
    );
    expect(await md.text()).toMatch(/^# A private article\n/);
    const html = await download("html");
    expect(html.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(html.headers.get("content-security-policy")).toBe("sandbox");
    expect(await html.text()).toContain("<title>A private article</title>");
    expect((await download("pdf")).status).toBe(400);
  });
});
