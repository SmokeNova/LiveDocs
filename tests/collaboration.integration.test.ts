import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import * as Y from "yjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { articleService } from "@/modules/articles/data/article-service";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { collaborationHttp } from "@/modules/collaboration/data/collaboration-http";
import { decodeDocument, encodeDocument } from "@/modules/collaboration/utils/document-codec";
import { caretOptions } from "@/modules/collaboration/utils/carets";
import { articleIdFromRoom, roomIdFor } from "@/modules/collaboration/utils/presence";
import { roomAccess } from "@/modules/collaboration/data/room-access";
import type { RoomAccess, RoomEvent, RoomGateway } from "@/modules/collaboration/types";
import { sharingService } from "@/modules/sharing/data/sharing-service";
import { AppError } from "@/server/errors";
import { articleDocuments, articles, articleShares } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import { avatarDeliveryUrl } from "@/modules/account/utils/avatar-url";

const paragraph = (text: string): JSONContent => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

/** What both realtime servers answer for a room that was never created (or was deleted). */
const missingRoom = () => Object.assign(new Error("Room not found"), { status: 404 });

/**
 * In-memory stand-in for realtime: one Yjs document and one permission list per room. Like the
 * real server, it never creates a room implicitly: only `ensureRoom` does.
 */
function fakeRooms() {
  const rooms = new Map<string, Y.Doc>();
  const writes: string[] = [];
  const tokens: { userId: string; name: string; avatar?: string }[] = [];
  const accesses = new Map<string, Map<string, RoomAccess>>();
  /** Every permission change, reconnect and broadcast, in order. */
  const calls: string[] = [];
  const events: { roomId: string; event: RoomEvent }[] = [];
  const failures: Partial<Record<"setAccess" | "broadcast", Error>> = {};
  const fail = (name: keyof typeof failures) => {
    if (failures[name]) throw failures[name];
  };
  const gateway: RoomGateway = {
    async ensureRoom(roomId) {
      if (!rooms.has(roomId)) rooms.set(roomId, new Y.Doc());
    },
    async readDocument(roomId) {
      const room = rooms.get(roomId);
      if (!room) throw missingRoom();
      return Y.encodeStateAsUpdate(room);
    },
    async writeDocument(roomId, update) {
      const room = rooms.get(roomId);
      if (!room) throw missingRoom();
      writes.push(roomId);
      Y.applyUpdate(room, update);
    },
    async setAccess(roomId, userId, access) {
      fail("setAccess");
      if (!rooms.has(roomId)) throw missingRoom();
      calls.push(`access:${userId}:${access}`);
      const room = accesses.get(roomId) ?? new Map<string, RoomAccess>();
      if (access) room.set(userId, access);
      else room.delete(userId);
      accesses.set(roomId, room);
    },
    async identify(userId, info) {
      tokens.push({ userId, name: info.name, ...(info.avatar ? { avatar: info.avatar } : {}) });
      return { status: 200, body: JSON.stringify({ token: `id:${userId}` }) };
    },
    async disconnectAll() {
      calls.push("disconnect");
    },
    async broadcast(roomId, event) {
      fail("broadcast");
      calls.push(`event:${event.type}`);
      events.push({ roomId, event });
    },
    async deleteRoom(roomId) {
      rooms.delete(roomId);
      accesses.delete(roomId);
    },
  };
  /** What a collaborator typing in the editor would leave in the room. */
  const type = (roomId: string, content: JSONContent) => {
    const next = new Y.Doc();
    Y.applyUpdate(next, encodeDocument(content));
    rooms.set(roomId, next);
  };
  /** What realtime would let this user do on their next connect. */
  const accessOf = (roomId: string, userId: string) => accesses.get(roomId)?.get(userId) ?? null;
  return { rooms, writes, tokens, calls, events, failures, gateway, type, accessOf };
}

describe("Live collaboration through committed migrations", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  let fake = fakeRooms();
  let service = collaborationService(db, fake.gateway);
  let id: string;
  const saved = doc(
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Saved heading" }] },
    paragraph("Saved before realtime."),
  );
  async function share(recipientId: string, role: "Viewer" | "Editor") {
    await db.insert(articleShares).values({
      articleId: id,
      email: `${recipientId}@example.com`,
      recipientId,
      inviterId: "owner",
      role,
      state: "active",
      expiresAt: new Date(Date.now() + 86400000),
    });
  }
  const snapshot = async () =>
    (await db.select().from(articleDocuments).where(eq(articleDocuments.articleId, id)))[0];

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
  });
  beforeEach(async () => {
    await db.delete(user);
    await db.insert(user).values(
      ["owner", "viewer", "editor", "stranger"].map((id) => ({
        id,
        name: id === "owner" ? "Olive Owner" : id,
        email: `${id}@example.com`,
        emailVerified: true,
      })),
    );
    fake = fakeRooms();
    service = collaborationService(db, fake.gateway);
    id = (await articleService(db, "owner").create({ title: "Live article" })).id;
    await db
      .update(articleDocuments)
      .set({ content: saved, text: "Saved heading\n\nSaved before realtime." })
      .where(eq(articleDocuments.articleId, id));
    await share("viewer", "Viewer");
    await share("editor", "Editor");
  });
  afterAll(() => postgres.close());

  it("round-trips rich documents through Yjs without changing them", () => {
    const rich = doc(
      paragraph("Text"),
      {
        type: "taskList",
        content: [{ type: "taskItem", attrs: { checked: true }, content: [paragraph("Done")] }],
      },
      {
        type: "table",
        content: [
          { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph" }] }] },
        ],
      },
    );
    expect(decodeDocument(encodeDocument(rich))).toEqual(validateDocument(rich));
    expect(decodeDocument(Y.encodeStateAsUpdate(new Y.Doc()))).toBeNull();
  });

  it("seeds the room from the saved article exactly once and grants write to owners", async () => {
    await service.authorize("owner", roomIdFor(id));
    await service.authorize("owner", roomIdFor(id));
    expect(fake.writes).toHaveLength(1);
    expect(decodeDocument(await fake.gateway.readDocument(roomIdFor(id)))).toEqual(
      validateDocument(saved),
    );
    const [row] = await db.select().from(articles).where(eq(articles.id, id));
    expect(row.documentMode).toBe("collaborative");
    expect(fake.tokens.at(-1)).toEqual({ userId: "owner", name: "Olive Owner" });
    expect(fake.accessOf(roomIdFor(id), "owner")).toBe("write");
    // A profile photo travels with the identity, so other people's avatars show it, but only an
    // upload in the person's own folder; any other address stays out of other people's browsers.
    vi.stubEnv("CLOUDINARY_URL", "cloudinary://key:secret@demo");
    try {
      const photo = avatarDeliveryUrl(
        "demo",
        "livedocs/avatars/owner/0f8fad5b-d9cb-469f-a165-70867728950e",
        1,
      );
      await db.update(user).set({ image: photo }).where(eq(user.id, "owner"));
      await service.authorize("owner", roomIdFor(id));
      expect(fake.tokens.at(-1)).toEqual({ userId: "owner", name: "Olive Owner", avatar: photo });
      await db
        .update(user)
        .set({ image: "https://tracker.example/p.png" })
        .where(eq(user.id, "owner"));
      await service.authorize("owner", roomIdFor(id));
      expect(fake.tokens.at(-1)).toEqual({ userId: "owner", name: "Olive Owner" });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("seeds once when two people open a saved article at the same moment", async () => {
    await Promise.all([
      service.authorize("owner", roomIdFor(id)),
      service.authorize("editor", roomIdFor(id)),
    ]);
    expect(fake.writes).toHaveLength(1);
  });

  it("never duplicates content a failed earlier attempt already put in the room", async () => {
    fake.type(roomIdFor(id), doc(paragraph("Already live.")));
    await service.authorize("owner", roomIdFor(id));
    expect(fake.writes).toHaveLength(0);
    expect(decodeDocument(await fake.gateway.readDocument(roomIdFor(id)))).toEqual(
      validateDocument(doc(paragraph("Already live."))),
    );
  });

  describe("Articles already live before the realtime server changed", () => {
    // Postgres says the article is live, but its room was never moved to this server.
    beforeEach(async () => {
      await db.update(articles).set({ documentMode: "collaborative" }).where(eq(articles.id, id));
    });

    it("refuses to open a blank room and keeps the saved copy", async () => {
      for (const member of ["owner", "editor", "viewer"])
        await expect(service.authorize(member, roomIdFor(id))).rejects.toMatchObject({
          status: 503,
          code: "ROOM_NOT_READY",
        });
      // Nothing was created, seeded or granted, so nobody can type over the saved copy.
      expect(fake.rooms.size).toBe(0);
      expect(fake.writes).toHaveLength(0);
      expect(fake.tokens).toHaveLength(0);
      expect(fake.accessOf(roomIdFor(id), "owner")).toBeNull();
      await expect(service.sync("owner", id)).rejects.toMatchObject({ code: "ROOM_NOT_READY" });
      expect((await snapshot()).text).toBe("Saved heading\n\nSaved before realtime.");
      // Downloads still serve the saved copy.
      const download = await articleReaderService(db, "editor", false, service.refresh).download(
        id,
      );
      expect(await download.text()).toContain("Saved before realtime.");
    });

    it("opens normally once the room has been moved", async () => {
      await fake.gateway.ensureRoom(roomIdFor(id));
      await fake.gateway.writeDocument(roomIdFor(id), encodeDocument(doc(paragraph("Moved."))));
      await service.authorize("owner", roomIdFor(id));
      expect(fake.accessOf(roomIdFor(id), "owner")).toBe("write");
      expect(await service.sync("owner", id)).toEqual({ updated: true });
      expect((await snapshot()).text).toBe("Moved.");
    });

    it("explains the wait over HTTP instead of a generic failure", async () => {
      const handle = collaborationHttp({
        origin: () => "https://livedocs.test",
        session: async () => ({ user: { id: "owner" } }),
        service: () => service,
      });
      const response = await handle(
        new Request("https://livedocs.test/api/liveblocks-auth", {
          method: "POST",
          headers: { origin: "https://livedocs.test", "content-type": "application/json" },
          body: JSON.stringify({ room: roomIdFor(id) }),
        }),
        "room-auth",
      );
      expect(response.status).toBe(503);
      expect((await response.json()).error.code).toBe("ROOM_NOT_READY");
    });
  });

  it("gives Editors write, Viewers read-only, and refuses everyone else", async () => {
    await service.authorize("editor", roomIdFor(id));
    await service.authorize("viewer", roomIdFor(id));
    expect(fake.accessOf(roomIdFor(id), "editor")).toBe("write");
    expect(fake.accessOf(roomIdFor(id), "viewer")).toBe("read");
    await expect(service.authorize("stranger", roomIdFor(id))).rejects.toMatchObject({
      status: 404,
    });
    await db.update(articleShares).set({ state: "revoked" }).where(eq(articleShares.articleId, id));
    await expect(service.authorize("editor", roomIdFor(id))).rejects.toMatchObject({ status: 404 });
    for (const room of [`article:${id}x`, "article:../secret", id, `other:${id}`, 42])
      expect(() => articleIdFromRoom(room)).toThrow();
  });

  it("copies the live document into Postgres for lists, search and downloads", async () => {
    await service.authorize("editor", roomIdFor(id));
    fake.type(roomIdFor(id), doc(paragraph("Typed together in realtime.")));
    expect(await service.sync("editor", id)).toEqual({ updated: true });
    const row = await snapshot();
    expect(row.text).toBe("Typed together in realtime.");
    expect(row.excerpt).toBe("Typed together in realtime.");
    expect((await articleService(db, "owner").detail(id)).revision).toBe(2);
    expect(await service.sync("editor", id)).toEqual({ updated: false });
    const results = await articleService(db, "owner").list({ q: "together in realtime" });
    expect(results.total).toBe(1);
  });

  it("says why a live document too large for the saved copy isn't copied", async () => {
    await service.authorize("editor", roomIdFor(id));
    fake.type(roomIdFor(id), doc(paragraph("Fits.")));
    expect(await service.sync("editor", id)).toEqual({ updated: true });
    const long = Array.from({ length: 400 }, () => paragraph("x".repeat(800)));
    fake.type(roomIdFor(id), doc(...long));
    expect(await service.sync("editor", id)).toEqual({
      updated: false,
      problem: "DOCUMENT_TOO_LARGE",
    });
    expect((await snapshot()).text).toBe("Fits.");
    // Other callers (image retry, sharing) still get a plain "not changed".
    expect(await service.refresh(id)).toBe(false);
    // Many short lines are too large too, not "unsupported content".
    fake.type(roomIdFor(id), doc(...Array.from({ length: 6000 }, () => paragraph("a"))));
    expect(await service.sync("editor", id)).toEqual({
      updated: false,
      problem: "DOCUMENT_TOO_LARGE",
    });
    // Unsafe content says so, and only its code reaches the client.
    fake.type(roomIdFor(id), {
      type: "doc",
      content: [{ type: "image", attrs: { src: "javascript:alert(1)" } }],
    });
    expect(await service.sync("editor", id)).toEqual({
      updated: false,
      problem: "INVALID_DOCUMENT",
    });
    // Shortening it clears the problem.
    fake.type(roomIdFor(id), doc(paragraph("Short again.")));
    expect(await service.sync("editor", id)).toEqual({ updated: true });
  });

  it("hands only changed snapshots to image cleanup, and a cleanup failure never fails a sync", async () => {
    const seen: string[] = [];
    let fail = false;
    const withHook = collaborationService(db, fake.gateway, {
      afterSnapshot: async (articleId, content) => {
        seen.push(`${articleId}:${content.content?.[0]?.content?.[0]?.text}`);
        if (fail) throw new Error("Cloudinary is down");
      },
    });
    await withHook.authorize("editor", roomIdFor(id));
    fake.type(roomIdFor(id), doc(paragraph("First change.")));
    expect(await withHook.sync("editor", id)).toEqual({ updated: true });
    expect(await withHook.sync("editor", id)).toEqual({ updated: false });
    fail = true;
    fake.type(roomIdFor(id), doc(paragraph("Second change.")));
    expect(await withHook.sync("editor", id)).toEqual({ updated: true });
    expect(seen).toEqual([`${id}:First change.`, `${id}:Second change.`]);
  });

  it("lets only Editors and Owners request a snapshot, and skips articles not yet live", async () => {
    await expect(service.sync("viewer", id)).rejects.toMatchObject({ status: 403 });
    await expect(service.sync("stranger", id)).rejects.toMatchObject({ status: 404 });
    expect(await service.sync("owner", id)).toEqual({ updated: false });
    expect(fake.rooms.size).toBe(0);
  });

  it("keeps the last valid snapshot when the live document holds unsafe content", async () => {
    await service.authorize("owner", roomIdFor(id));
    fake.type(
      roomIdFor(id),
      doc({
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "click",
            marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
          },
        ],
      }),
    );
    expect(await service.refresh(id)).toBe(false);
    expect((await snapshot()).text).toBe("Saved heading\n\nSaved before realtime.");
  });

  it("refreshes the snapshot before a download and removes the room with the article", async () => {
    await service.authorize("owner", roomIdFor(id));
    fake.type(roomIdFor(id), doc(paragraph("Freshest words.")));
    const download = await articleReaderService(db, "editor", false, service.refresh).download(id);
    expect(await download.text()).toContain("Freshest words.");
    await articleService(db, "owner", { afterDelete: service.removeRoom }).delete(id);
    expect(fake.rooms.has(roomIdFor(id))).toBe(false);
  });

  it("only accepts presence tokens as caret colours", () => {
    expect(caretOptions.selectionRender({ color: "var(--color-collab-3)" }).style).toBe(
      "--presence: var(--color-collab-3)",
    );
    for (const color of ["red; background: url(https://evil.test)", "#fff", undefined])
      expect(caretOptions.selectionRender({ color }).style).toBe(
        "--presence: var(--color-collab-1)",
      );
  });

  describe("Narrowing access in a live room", () => {
    const mail = { origin: () => "https://livedocs.test", send: async () => true };
    const sharing = () => sharingService(db, "owner", mail, roomAccess(fake.gateway));
    const revision = async () => (await sharing().state(id)).revision;
    const shareOf = async (recipientId: string) =>
      (await db.select().from(articleShares).where(eq(articleShares.recipientId, recipientId)))[0];
    const room = () => roomIdFor(id);
    beforeEach(async () => {
      for (const member of ["owner", "editor", "viewer"]) await service.authorize(member, room());
      fake.calls.length = 0;
    });

    it("removes a revoked member and announces the change without disconnecting the room", async () => {
      const editor = await shareOf("editor");
      await sharing().revoke(id, editor.id, { revision: await revision() });
      expect(fake.accessOf(room(), "editor")).toBeNull();
      expect(fake.calls).toEqual(["access:editor:null", "event:access"]);
      expect((await shareOf("editor")).state).toBe("revoked");
      await expect(service.authorize("editor", room())).rejects.toMatchObject({ status: 404 });
      expect(fake.accessOf(room(), "owner")).toBe("write");
    });

    it("makes a downgraded Editor read-only in the room; upgrades apply on the next connect", async () => {
      const editor = await shareOf("editor");
      await sharing().changeRole(id, editor.id, { revision: await revision(), role: "Viewer" });
      expect(fake.accessOf(room(), "editor")).toBe("read");
      expect(fake.calls).toEqual(["access:editor:read", "event:access"]);

      fake.calls.length = 0;
      const viewer = await shareOf("viewer");
      await sharing().changeRole(id, viewer.id, { revision: await revision(), role: "Editor" });
      // Never widened from sharing: the room stays as strict as it was until Postgres says so.
      expect(fake.calls).toEqual(["event:access"]);
      expect(fake.accessOf(room(), "viewer")).toBe("read");
      await service.authorize("viewer", room());
      expect(fake.accessOf(room(), "viewer")).toBe("write");
    });

    it("copies a new grant into an open room, so the recipient's first connect is admitted", async () => {
      await sharing().invite(id, {
        revision: await revision(),
        email: "stranger@example.com",
        role: "Editor",
      });
      expect(fake.accessOf(room(), "stranger")).toBe("write");
      expect((await shareOf("stranger")).state).toBe("active");
    });

    it("also narrows the room when re-inviting someone with a lower role", async () => {
      await sharing().invite(id, {
        revision: await revision(),
        email: "editor@example.com",
        role: "Viewer",
      });
      expect(fake.accessOf(room(), "editor")).toBe("read");
      expect(fake.calls.slice(0, 2)).toEqual(["access:editor:read", "event:access"]);
    });

    it("keeps the grant when realtime can't be narrowed, so write access never outlives it", async () => {
      const editor = await shareOf("editor");
      const before = await revision();
      fake.failures.setAccess = new Error("Realtime unavailable");
      await expect(sharing().revoke(id, editor.id, { revision: before })).rejects.toThrow();
      expect((await shareOf("editor")).state).toBe("active");
      expect(await revision()).toBe(before);
      fake.failures.setAccess = new Error("realtime unavailable");
      await expect(
        sharing().changeRole(id, editor.id, { revision: before, role: "Viewer" }),
      ).rejects.toThrow();
      expect((await shareOf("editor")).role).toBe("Editor");
    });

    it("still revokes when realtime is not configured, and a failed announcement is not fatal", async () => {
      fake.failures.setAccess = new AppError(503, "REALTIME_NOT_CONFIGURED", "Not configured.");
      fake.failures.broadcast = new Error("realtime unavailable");
      const editor = await shareOf("editor");
      await sharing().revoke(id, editor.id, { revision: await revision() });
      expect((await shareOf("editor")).state).toBe("revoked");
    });

    it("leaves realtime alone for pending invitations and articles that never went live", async () => {
      const pending = await sharing().invite(id, {
        revision: await revision(),
        email: "unknown@example.com",
        role: "Editor",
      });
      fake.calls.length = 0;
      await sharing().revoke(id, pending.shareId, { revision: await revision() });
      expect(fake.calls).toEqual(["event:access"]);

      const local = (await articleService(db, "owner").create({ title: "Not live" })).id;
      await db.insert(articleShares).values({
        articleId: local,
        email: "editor@example.com",
        recipientId: "editor",
        inviterId: "owner",
        role: "Editor",
        state: "active",
        expiresAt: new Date(Date.now() + 86400000),
      });
      const [grant] = await db
        .select()
        .from(articleShares)
        .where(eq(articleShares.articleId, local));
      fake.calls.length = 0;
      await sharing().revoke(local, grant.id, {
        revision: (await sharing().state(local)).revision,
      });
      expect(fake.calls).toEqual([]);
    });

    it("hands renames to the server-side announcer", async () => {
      const renamed: string[] = [];
      await articleService(db, "editor", {
        afterRename: async (article) =>
          void renamed.push(`${article.documentMode}:${article.title}`),
      }).update(id, { title: "Renamed live" });
      expect(renamed).toEqual(["collaborative:Renamed live"]);
    });
  });

  describe("HTTP boundary", () => {
    const origin = "https://livedocs.test";
    const handler = (session: { user: { id: string } } | null = { user: { id: "owner" } }) =>
      collaborationHttp({
        origin: () => origin,
        session: async () => session,
        service: () => service,
      });
    const post = (body: string, from = origin) =>
      new Request(`${origin}/api/liveblocks-auth`, {
        method: "POST",
        headers: { origin: from, "content-type": "application/json" },
        body,
      });

    it("returns the realtime token only to verified, same-origin members", async () => {
      const ok = await handler()(post(JSON.stringify({ room: roomIdFor(id) })), "room-auth");
      expect(ok.status).toBe(200);
      expect(await ok.json()).toEqual({ token: "id:owner" });
      expect(ok.headers.get("cache-control")).toContain("no-store");
      expect(
        (await handler(null)(post(JSON.stringify({ room: roomIdFor(id) })), "room-auth")).status,
      ).toBe(401);
      expect(
        (
          await handler()(
            post(JSON.stringify({ room: roomIdFor(id) }), "https://attacker.test"),
            "room-auth",
          )
        ).status,
      ).toBe(403);
      expect(
        (
          await handler({ user: { id: "stranger" } })(
            post(JSON.stringify({ room: roomIdFor(id) })),
            "room-auth",
          )
        ).status,
      ).toBe(404);
      expect((await handler()(post('{"room":"lobby"}'), "room-auth")).status).toBe(400);
      expect(
        (await handler()(new Request(`${origin}/api/liveblocks-auth`), "room-auth")).status,
      ).toBe(405);
    });

    it("hides gateway failures behind a generic message", async () => {
      const failing = collaborationHttp({
        origin: () => origin,
        session: async () => ({ user: { id: "owner" } }),
        service: () =>
          collaborationService(db, {
            ...fake.gateway,
            ensureRoom: async () => {
              throw new Error("sk_secret_value");
            },
          }),
      });
      const response = await failing(post(JSON.stringify({ room: roomIdFor(id) })), "room-auth");
      expect(response.status).toBe(503);
      expect(await response.text()).not.toContain("sk_secret");
    });
  });
});
