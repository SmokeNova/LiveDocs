import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import * as Y from "yjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { articleService } from "@/modules/articles/data/article-service";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { collaborationHttp } from "@/modules/collaboration/data/collaboration-http";
import { decodeDocument, encodeDocument } from "@/modules/collaboration/utils/document-codec";
import { caretOptions } from "@/modules/collaboration/utils/carets";
import { articleIdFromRoom, roomIdFor } from "@/modules/collaboration/utils/presence";
import type { RoomGateway } from "@/modules/collaboration/types";
import { articleDocuments, articles, articleShares } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";

const paragraph = (text: string): JSONContent => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

/** In-memory stand-in for Liveblocks: one Yjs document per room. */
function fakeRooms() {
  const rooms = new Map<string, Y.Doc>();
  const writes: string[] = [];
  const tokens: { userId: string; roomId: string; access: string; name: string }[] = [];
  const gateway: RoomGateway = {
    async ensureRoom(roomId) {
      if (!rooms.has(roomId)) rooms.set(roomId, new Y.Doc());
    },
    async readDocument(roomId) {
      return Y.encodeStateAsUpdate(rooms.get(roomId) ?? new Y.Doc());
    },
    async writeDocument(roomId, update) {
      writes.push(roomId);
      Y.applyUpdate(rooms.get(roomId)!, update);
    },
    async authorize(userId, info, roomId, access) {
      tokens.push({ userId, roomId, access, name: info.name });
      return { status: 200, body: JSON.stringify({ token: `${userId}:${access}` }) };
    },
    async deleteRoom(roomId) {
      rooms.delete(roomId);
    },
  };
  /** What a collaborator typing in the editor would leave in the room. */
  const type = (roomId: string, content: JSONContent) => {
    const next = new Y.Doc();
    Y.applyUpdate(next, encodeDocument(content));
    rooms.set(roomId, next);
  };
  return { rooms, writes, tokens, gateway, type };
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
    expect(fake.tokens.at(-1)).toMatchObject({
      userId: "owner",
      access: "write",
      name: "Olive Owner",
    });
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

  it("gives Editors write, Viewers read-only, and refuses everyone else", async () => {
    await service.authorize("editor", roomIdFor(id));
    await service.authorize("viewer", roomIdFor(id));
    expect(fake.tokens.map((token) => token.access)).toEqual(["write", "read"]);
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

    it("returns the Liveblocks token only to verified, same-origin members", async () => {
      const ok = await handler()(post(JSON.stringify({ room: roomIdFor(id) })), "room-auth");
      expect(ok.status).toBe(200);
      expect(await ok.json()).toEqual({ token: "owner:write" });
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
