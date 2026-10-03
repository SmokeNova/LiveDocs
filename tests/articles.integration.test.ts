import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, count } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { articleService } from "@/modules/articles/data/article-service";
import { articleHttp } from "@/modules/articles/data/article-http";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { articleListSchema } from "@/modules/articles/schemas";
import { EMPTY_DOCUMENT, MAX_ARTICLES, MAX_REQUEST_BYTES } from "@/modules/articles/constants";
import { articles, articleDocuments } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";

const document = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "A useful heading" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Persistent writing with 100% literal_search and " },
        {
          type: "text",
          text: "a link",
          marks: [{ type: "link", attrs: { href: "https://example.com" } }],
        },
      ],
    },
  ],
};

describe("Persistent articles through committed PostgreSQL migrations", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const owner = articleService(db, "owner");
  const other = articleService(db, "other");
  const quota = articleService(db, "quota");
  let id: string;
  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    await db
      .insert(user)
      .values(
        ["owner", "other", "quota"].map((id) => ({ id, name: id, email: `${id}@example.com` })),
      );
  });
  afterAll(() => postgres.close());

  it("atomically creates UUID metadata and a portable blank document", async () => {
    const article = await owner.create({ title: " First draft " });
    id = article.id;
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(article.title).toBe("First draft");
    expect(article.content).toEqual(EMPTY_DOCUMENT);
    expect(article.revision).toBe(1);
    expect(await owner.detail(id)).toEqual(article);
  });
  it("persists title/content together, derives search text and advances revision", async () => {
    const saved = await owner.update(id, { title: "A document", content: document, revision: 1 });
    expect(saved.revision).toBe(2);
    expect(saved.content).toEqual(validateDocument(document));
    expect((await owner.detail(id)).title).toBe("A document");
    const [row] = await db
      .select()
      .from(articleDocuments)
      .where(eq(articleDocuments.articleId, id));
    expect(row.text).toContain("100% literal_search");
    expect(row.excerpt).toContain("A useful heading");
  });
  it("hides another owner's list/detail and denies updates/deletion", async () => {
    expect((await other.list({})).items).toEqual([]);
    for (const operation of [
      () => other.detail(id),
      () => other.update(id, { revision: 2, title: "Stolen" }),
      () => other.delete(id),
    ])
      await expect(operation()).rejects.toMatchObject({ status: 404 });
    expect((await owner.detail(id)).title).toBe("A document");
  });
  it("rejects stale saves without changing either document or metadata", async () => {
    await expect(
      owner.update(id, { revision: 1, title: "Stale", content: EMPTY_DOCUMENT }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await owner.detail(id)).revision).toBe(2);
  });
  it("lets exactly one simultaneous writer advance a revision", async () => {
    const results = await Promise.allSettled([
      owner.update(id, { revision: 2, title: "Winner one" }),
      owner.update(id, { revision: 2, title: "Winner two" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect((await owner.detail(id)).revision).toBe(3);
  });
  it("searches full document text and treats SQL wildcards literally", async () => {
    expect((await owner.list({ q: "100% literal_search" })).total).toBe(1);
    expect((await owner.list({ q: "%" })).total).toBe(1);
    expect((await owner.list({ q: "_' OR 1=1 --" })).total).toBe(0);
    expect((await owner.list({ scope: "shared" })).total).toBe(0);
    expect((await owner.list({ scope: "mine" })).total).toBe(1);
  });
  it("paginates, clamps an out-of-range page and reverses every stable sort", async () => {
    for (let n = 0; n < 12; n++)
      await owner.create({ title: `Article ${String(n).padStart(2, "0")}` });
    const first = await owner.list({ sort: "title", direction: "asc", pageSize: 10 });
    const second = await owner.list({ sort: "title", direction: "asc", page: 2, pageSize: 10 });
    expect(first.total).toBe(13);
    expect(first.items).toHaveLength(10);
    expect(second.items).toHaveLength(3);
    expect(new Set([...first.items, ...second.items].map((r) => r.id)).size).toBe(13);
    expect((await owner.list({ page: 100 })).page).toBe(2);
    for (const sort of ["title", "updated", "created"]) {
      const ascending = await owner.list({ sort, direction: "asc", pageSize: 50 });
      const descending = await owner.list({ sort, direction: "desc", pageSize: 50 });
      expect(descending.items.map((r) => r.id)).toEqual(ascending.items.map((r) => r.id).reverse());
    }
  });
  it("validates inputs and rolls back unsupported documents", async () => {
    await expect(owner.create({ ownerId: "other" })).rejects.toThrow();
    await expect(owner.create({ title: "" })).rejects.toThrow();
    await expect(owner.detail("123")).rejects.toThrow();
    await expect(
      owner.update(id, {
        revision: 3,
        title: "No commit",
        content: { type: "doc", content: [{ type: "unknown" }] },
      }),
    ).rejects.toMatchObject({ status: 422 });
    expect((await owner.detail(id)).revision).toBe(3);
    expect((await owner.detail(id)).title).not.toBe("No commit");
  });
  it("guards collaborative mode against the local JSON writer", async () => {
    await db.update(articles).set({ documentMode: "collaborative" }).where(eq(articles.id, id));
    await expect(owner.update(id, { revision: 3, content: EMPTY_DOCUMENT })).rejects.toMatchObject({
      status: 409,
      code: "COLLABORATIVE_DOCUMENT",
    });
    await db.update(articles).set({ documentMode: "local" }).where(eq(articles.id, id));
  });
  it("enforces the article quota under simultaneous creation", async () => {
    const rows = await db
      .insert(articles)
      .values(
        Array.from({ length: MAX_ARTICLES - 1 }, (_, n) => ({
          ownerId: "quota",
          title: `Quota ${n}`,
        })),
      )
      .returning({ id: articles.id });
    await db
      .insert(articleDocuments)
      .values(rows.map(({ id }) => ({ articleId: id, content: EMPTY_DOCUMENT })));
    const results = await Promise.allSettled([quota.create({}), quota.create({})]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const [row] = await db
      .select({ value: count() })
      .from(articles)
      .where(eq(articles.ownerId, "quota"));
    expect(row.value).toBe(MAX_ARTICLES);
    await expect(quota.create({})).rejects.toMatchObject({ status: 429 });
  });
  it("deletes only the authorized metadata and cascades its document", async () => {
    await owner.delete(id);
    await expect(owner.detail(id)).rejects.toMatchObject({ status: 404 });
    expect(
      await db.select().from(articleDocuments).where(eq(articleDocuments.articleId, id)),
    ).toEqual([]);
    expect((await quota.list({})).total).toBe(MAX_ARTICLES);
  });

  describe("HTTP boundary", () => {
    const origin = "http://localhost:3000";
    const handle = articleHttp({
      session: async () => ({ user: { id: "owner" } }),
      service: (id) => articleService(db, id),
      origin: () => origin,
    });
    const request = (
      method: string,
      body?: string,
      requestOrigin = origin,
      path = "/api/articles",
    ) =>
      new Request(`${origin}${path}`, {
        method,
        headers: { origin: requestOrigin, "content-type": "application/json" },
        body,
      });
    it("requires a validated session without a redirect", async () => {
      const unauth = articleHttp({
        session: async () => null,
        service: () => owner,
        origin: () => origin,
      });
      expect((await unauth(request("GET"))).status).toBe(401);
      expect((await unauth(request("POST", "{}"))).status).toBe(401);
    });
    it("rejects cross-origin and missing-origin writes", async () => {
      expect((await handle(request("POST", "{}", "https://attacker.example"))).status).toBe(403);
      expect(
        (
          await handle(
            new Request(`${origin}/api/articles`, { method: "DELETE" }),
            crypto.randomUUID(),
          )
        ).status,
      ).toBe(403);
    });
    it("returns clear validation, content type and streaming size errors", async () => {
      expect((await handle(request("POST", "not-json"))).status).toBe(400);
      expect((await handle(request("POST", JSON.stringify({ ownerId: "other" })))).status).toBe(
        400,
      );
      expect(
        (await handle(request("GET", undefined, origin, "/api/articles?page=-1"))).status,
      ).toBe(400);
      expect(
        (
          await handle(
            new Request(`${origin}/api/articles`, {
              method: "POST",
              headers: { origin },
              body: "{}",
            }),
          )
        ).status,
      ).toBe(415);
      expect(
        (await handle(request("POST", `{"title":"${"a".repeat(MAX_REQUEST_BYTES)}"}`))).status,
      ).toBe(413);
    });
    it("round-trips create/read/update/delete with safe private responses", async () => {
      const created = await handle(request("POST", '{"title":"HTTP test"}'));
      expect(created.status).toBe(201);
      expect(created.headers.get("cache-control")).toContain("no-store");
      const value = await created.json();
      expect((await handle(request("GET"), value.id)).status).toBe(200);
      expect(
        (await handle(request("PATCH", '{"revision":1,"title":"Renamed"}'), value.id)).status,
      ).toBe(200);
      expect(
        (await handle(request("PATCH", '{"revision":1,"title":"Stale"}'), value.id)).status,
      ).toBe(409);
      expect((await handle(request("DELETE"), value.id)).status).toBe(204);
      expect((await handle(request("GET"), value.id)).status).toBe(404);
    });
    it("does not leak backend failures", async () => {
      const failing = articleHttp({
        session: async () => {
          throw new Error("private database URL");
        },
        service: () => owner,
        origin: () => origin,
      });
      const result = await failing(request("GET"));
      expect(result.status).toBe(503);
      expect(await result.text()).not.toContain("private database URL");
    });
  });
});

describe("Shared document validation and Insights", () => {
  it("counts a link once across inline formatting and preserves hard-break words", () => {
    const link = { type: "link", attrs: { href: "https://example.com" } };
    expect(
      documentInsights({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Read", marks: [link] },
              { type: "text", text: " this", marks: [link, { type: "bold" }] },
              { type: "hardBreak" },
              { type: "text", text: "today" },
            ],
          },
        ],
      }),
    ).toMatchObject({ links: 1, words: 3, text: "Read this\ntoday" });
  });
  it("accepts rich formatting, task lists, tables and safe images", () => {
    const rich = {
      type: "doc",
      content: [
        ...document.content,
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: true },
              content: [{ type: "paragraph", content: [{ type: "text", text: "Done" }] }],
            },
          ],
        },
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [{ type: "tableCell", content: [{ type: "paragraph" }] }],
            },
          ],
        },
        { type: "image", attrs: { src: "https://example.com/image.png", alt: "Test image" } },
      ],
    };
    expect(validateDocument(rich).content).toHaveLength(5);
    expect(documentInsights(validateDocument(document))).toMatchObject({
      headings: 1,
      paragraphs: 1,
      links: 1,
      readingMinutes: 1,
    });
  });
  it("rejects unsafe URLs, unrecognized attributes/marks and invalid nesting", () => {
    for (const content of [
      { type: "doc", content: [{ type: "image", attrs: { src: "data:image/png;base64,aaa" } }] },
      {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "x",
                marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
              },
            ],
          },
        ],
      },
      { type: "doc", content: [{ type: "paragraph", attrs: { onclick: "evil()" } }] },
      { type: "doc", content: [{ type: "text", text: "illegal root" }] },
    ])
      expect(() => validateDocument(content)).toThrow();
  });
  it("bounds document bytes and recursive work", () => {
    expect(() =>
      validateDocument({
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "x".repeat(262144) }] }],
      }),
    ).toThrow();
    let deep: unknown = { type: "paragraph" };
    for (let i = 0; i < 35; i++) deep = { type: "blockquote", content: [deep] };
    expect(() => validateDocument({ type: "doc", content: [deep] })).toThrow();
    expect(articleListSchema.safeParse({ pageSize: 1000 }).success).toBe(false);
  });
});
