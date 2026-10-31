import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { articleService } from "@/modules/articles/data/article-service";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { mediaHttp } from "@/modules/media/data/media-http";
import { mediaService } from "@/modules/media/data/media-service";
import {
  MAX_IMAGES_PER_ARTICLE,
  MAX_UPLOADS_PER_DAY,
  PENDING_UPLOAD_MS,
} from "@/modules/media/constants";
import type { MediaGateway } from "@/modules/media/types";
import {
  foreignUploadSource,
  imageDeliveryUrl,
  imageFileError,
  imagePublicId,
  parseUploadedImage,
  referencedImageIds,
} from "@/modules/media/utils/image-paths";
import { AppError } from "@/server/errors";
import { articleDocuments, articleImages, articleShares } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";

/** In-memory stand-in for Cloudinary: records signatures and deletions. */
function fakeCloudinary() {
  const calls: string[] = [];
  const signed: Record<string, string>[] = [];
  let configured = true;
  let failDelete = false;
  const gateway: MediaGateway = {
    isConfigured: () => configured,
    cloudName() {
      if (!configured)
        throw new AppError(503, "MEDIA_NOT_CONFIGURED", "Image uploads are not configured.");
      return "demo";
    },
    signUpload(params) {
      if (!configured)
        throw new AppError(503, "MEDIA_NOT_CONFIGURED", "Image uploads are not configured.");
      signed.push(params);
      return { cloudName: "demo", apiKey: "key", signature: "signed" };
    },
    async listByPrefix() {
      return [];
    },
    async deleteByPrefix(prefix) {
      calls.push(`prefix:${prefix}`);
    },
    async deleteImages(publicIds) {
      if (failDelete) throw new Error("Cloudinary is down");
      calls.push(...publicIds.map((id) => `delete:${id}`));
    },
  };
  return {
    gateway,
    calls,
    signed,
    configure: (value: boolean) => (configured = value),
    failDeletes: (value: boolean) => (failDelete = value),
  };
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe("Image uploads through committed migrations", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  let fake = fakeCloudinary();
  let clock = new Date("2026-10-17T12:00:00Z");
  const media = () => mediaService(db, fake.gateway, () => clock);
  let id: string;
  const withImages = (...srcs: string[]): JSONContent =>
    validateDocument({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Body" }] },
        ...srcs.map((src) => ({ type: "image", attrs: { src, alt: "Picture" } })),
      ],
    });
  const urlFor = (imageId: string, article = id) =>
    imageDeliveryUrl("demo", imagePublicId(article, imageId), 1760000000);
  const imageIdOf = (publicId: string) => publicId.split("/").at(-1)!;
  const rows = () => db.select().from(articleImages).where(eq(articleImages.articleId, id));

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
  });
  beforeEach(async () => {
    fake = fakeCloudinary();
    clock = new Date("2026-10-17T12:00:00Z");
    await db.delete(user);
    await db.insert(user).values(
      ["owner", "viewer", "editor", "stranger"].map((id) => ({
        id,
        name: id,
        email: `${id}@example.com`,
        emailVerified: true,
      })),
    );
    id = (await articleService(db, "owner").create({ title: "Pictures" })).id;
    for (const [recipientId, role] of [
      ["viewer", "Viewer"],
      ["editor", "Editor"],
    ] as const)
      await db.insert(articleShares).values({
        articleId: id,
        email: `${recipientId}@example.com`,
        recipientId,
        inviterId: "owner",
        role,
        state: "active",
        expiresAt: new Date(Date.now() + DAY),
      });
  });
  afterAll(() => postgres.close());

  it("signs a single upload into the article's folder for Owners and Editors only", async () => {
    const ticket = await media().createUpload("editor", id);
    const [row] = await rows();
    expect(ticket.publicId).toBe(`livedocs/articles/${id}/${row.id}`);
    expect(ticket.uploadUrl).toBe("https://api.cloudinary.com/v1_1/demo/image/upload");
    expect(ticket.fields).toMatchObject({
      public_id: ticket.publicId,
      allowed_formats: "png,jpg,jpeg,webp,gif",
      overwrite: "false",
      transformation: "c_limit,w_2560,h_2560",
      timestamp: String(clock.getTime() / 1000),
      api_key: "key",
      signature: "signed",
    });
    expect(row.uploadedBy).toBe("editor");
    await media().createUpload("owner", id);
    await expect(media().createUpload("viewer", id)).rejects.toMatchObject({ status: 403 });
    await expect(media().createUpload("stranger", id)).rejects.toMatchObject({ status: 404 });
    await expect(media().createUpload("owner", "not-a-uuid")).rejects.toThrow();
    expect(await rows()).toHaveLength(2);
  });

  it("uses no slot when uploads are not configured", async () => {
    fake.configure(false);
    await expect(media().createUpload("owner", id)).rejects.toMatchObject({
      status: 503,
      code: "MEDIA_NOT_CONFIGURED",
    });
    expect(await rows()).toHaveLength(0);
    // Cleanup quietly does nothing until Cloudinary is set up.
    await media().removeArticleImages(id);
    await media().sweep(id, withImages());
    expect(fake.calls).toEqual([]);
  });

  it("counts the images the saved copy shows plus uploads still on their way", async () => {
    const save = (ids: string[]) =>
      db
        .update(articleDocuments)
        .set({ content: withImages(...ids.map((imageId) => urlFor(imageId))) })
        .where(eq(articleDocuments.articleId, id));
    const placed = await db
      .insert(articleImages)
      .values(
        Array.from({ length: MAX_IMAGES_PER_ARTICLE }, () => ({
          articleId: id,
          uploadedBy: "editor",
          createdAt: new Date(clock.getTime() - 2 * DAY),
        })),
      )
      .returning({ id: articleImages.id });
    await save(placed.map((row) => row.id));
    await expect(media().createUpload("owner", id)).rejects.toMatchObject({
      status: 429,
      code: "IMAGE_LIMIT",
    });
    // Removing an image frees its slot as soon as the saved copy drops it, with no grace period.
    await save(placed.slice(1).map((row) => row.id));
    await media().createUpload("owner", id);
    // The new upload isn't in the saved copy yet, but it holds the slot while it may be landing.
    await expect(media().createUpload("owner", id)).rejects.toMatchObject({ code: "IMAGE_LIMIT" });
    clock = new Date(clock.getTime() + PENDING_UPLOAD_MS + 1);
    await media().createUpload("owner", id);
  });

  it("frees a recent upload's slot as soon as a placed image is removed", async () => {
    // The smoke-test case: ten images uploaded minutes ago, then one removed.
    const recent = await db
      .insert(articleImages)
      .values(
        Array.from({ length: MAX_IMAGES_PER_ARTICLE }, () => ({
          articleId: id,
          uploadedBy: "owner",
          createdAt: new Date(clock.getTime() - 60_000),
        })),
      )
      .returning({ id: articleImages.id });
    const ids = recent.map((row) => row.id);
    // The snapshot showing all ten marks them placed.
    const ten = withImages(...ids.map((imageId) => urlFor(imageId)));
    await db
      .update(articleDocuments)
      .set({ content: ten })
      .where(eq(articleDocuments.articleId, id));
    await media().sweep(id, ten);
    expect((await rows()).every((row) => row.placedAt)).toBe(true);
    await expect(media().createUpload("owner", id)).rejects.toMatchObject({ code: "IMAGE_LIMIT" });
    const nine = withImages(...ids.slice(1).map((imageId) => urlFor(imageId)));
    await db
      .update(articleDocuments)
      .set({ content: nine })
      .where(eq(articleDocuments.articleId, id));
    // Well inside the pending window, the removed image no longer holds a slot.
    await media().createUpload("owner", id);
  });

  it("re-reads the live document once before saying an article is full", async () => {
    const pending = await db
      .insert(articleImages)
      .values(
        Array.from({ length: MAX_IMAGES_PER_ARTICLE }, () => ({
          articleId: id,
          uploadedBy: "owner",
          createdAt: clock,
        })),
      )
      .returning({ id: articleImages.id });
    const refreshed: string[] = [];
    const withRefresh = (changed: boolean) =>
      mediaService(db, fake.gateway, () => clock, {
        // A real refresh writes the live document into the saved copy; here one upload drops out.
        refresh: async (articleId) => {
          refreshed.push(articleId);
          if (changed) await db.delete(articleImages).where(eq(articleImages.id, pending[0].id));
          return changed;
        },
      });
    // An unchanged copy means the article really is full.
    await expect(withRefresh(false).createUpload("owner", id)).rejects.toMatchObject({
      code: "IMAGE_LIMIT",
    });
    expect(refreshed).toEqual([id]);
    // A fresher copy that frees a slot lets this one through.
    await withRefresh(true).createUpload("owner", id);
    expect(refreshed).toEqual([id, id]);
    // Other refusals never trigger a refresh.
    await expect(withRefresh(true).createUpload("viewer", id)).rejects.toMatchObject({
      status: 403,
    });
    expect(refreshed).toEqual([id, id]);
  });

  it("limits uploads per person per day across articles", async () => {
    const other = (await articleService(db, "editor").create({ title: "Other" })).id;
    // Older than the pending window, so only the daily limit applies.
    await db.insert(articleImages).values(
      Array.from({ length: MAX_UPLOADS_PER_DAY }, (_, n) => ({
        articleId: other,
        uploadedBy: "editor",
        createdAt: new Date(clock.getTime() - PENDING_UPLOAD_MS - (n + 1) * 1000),
        detachedAt: clock,
      })),
    );
    await expect(media().createUpload("editor", other)).rejects.toMatchObject({
      status: 429,
      code: "UPLOAD_LIMIT",
    });
    clock = new Date(clock.getTime() + DAY);
    await media().createUpload("editor", other);
  });

  it("finds only this article's uploaded images in a document", () => {
    const own = crypto.randomUUID();
    const foreign = crypto.randomUUID();
    const content = withImages(
      urlFor(own),
      `${urlFor(own)}.png`,
      urlFor(foreign, crypto.randomUUID()),
      "https://example.com/livedocs/articles/x.png",
    );
    expect(referencedImageIds(content, id)).toEqual([own]);
  });

  it("finds images uploaded to another article so a pasted copy can be re-hosted", () => {
    const image = crypto.randomUUID();
    const other = crypto.randomUUID();
    const pasted = urlFor(image, other);
    expect(parseUploadedImage(pasted)).toEqual({
      cloudName: "demo",
      articleId: other,
      imageId: image,
    });
    // The original, untransformed upload, which Cloudinary can fetch and copy.
    expect(foreignUploadSource(pasted, id)).toBe(
      `https://res.cloudinary.com/demo/image/upload/livedocs/articles/${other}/${image}`,
    );
    // Pasting back into the article it came from needs no copy, whatever the ID's case.
    expect(foreignUploadSource(pasted, other.toUpperCase())).toBeNull();
    expect(foreignUploadSource(urlFor(image), id)).toBeNull();
    expect(foreignUploadSource("https://example.com/livedocs/articles/x.png", id)).toBeNull();
    expect(
      foreignUploadSource(
        `https://evil.example/res.cloudinary.com/x/image/upload/livedocs/articles/${other}/${image}`,
        id,
      ),
    ).toBeNull();
  });

  it("deletes an unused image after the grace period and keeps ones that come back", async () => {
    const kept = imageIdOf((await media().createUpload("owner", id)).publicId);
    const removed = imageIdOf((await media().createUpload("owner", id)).publicId);
    const fresh = () => media().createUpload("owner", id);

    // Both images are in the document: nothing to do.
    clock = new Date(clock.getTime() + 2 * HOUR);
    await media().sweep(id, withImages(urlFor(kept), urlFor(removed)));
    expect((await rows()).every((row) => row.detachedAt === null)).toBe(true);

    // One is removed, and a new upload hasn't reached the document yet.
    const pending = imageIdOf((await fresh()).publicId);
    await media().sweep(id, withImages(urlFor(kept)));
    const byId = async () => new Map((await rows()).map((row) => [row.id, row]));
    expect((await byId()).get(removed)?.detachedAt).toEqual(clock);
    expect((await byId()).get(pending)?.detachedAt).toBeNull();

    // Undo brings it back within the week.
    clock = new Date(clock.getTime() + 3 * DAY);
    await media().sweep(id, withImages(urlFor(kept), urlFor(removed)));
    expect((await byId()).get(removed)?.detachedAt).toBeNull();

    // Removed again and left for more than a week: deleted from Cloudinary, then from Postgres.
    await media().sweep(id, withImages(urlFor(kept), urlFor(pending)));
    clock = new Date(clock.getTime() + 8 * DAY);
    fake.failDeletes(true);
    await expect(media().sweep(id, withImages(urlFor(kept), urlFor(pending)))).rejects.toThrow();
    expect((await byId()).has(removed)).toBe(true);
    fake.failDeletes(false);
    await media().sweep(id, withImages(urlFor(kept), urlFor(pending)));
    expect(fake.calls).toEqual([`delete:${imagePublicId(id, removed)}`]);
    expect([...(await byId()).keys()].sort()).toEqual([kept, pending].sort());
  });

  it("removes an article's images when the article is deleted", async () => {
    await media().createUpload("owner", id);
    const service = articleService(db, "owner", {
      afterDelete: (articleId) => media().removeArticleImages(articleId),
    });
    await service.delete(id);
    expect(fake.calls).toEqual([`prefix:livedocs/articles/${id}/`]);
    expect(await rows()).toHaveLength(0);
  });

  it("checks file type and size before anything is sent", () => {
    const file = (type: string, size: number) =>
      new File([new Uint8Array(size)], "photo.png", { type });
    expect(imageFileError(file("image/png", 1024))).toBeNull();
    expect(imageFileError(file("image/svg+xml", 1024))).toMatch(/PNG, JPEG, WebP or GIF/);
    expect(imageFileError(file("image/jpeg", 5 * 1024 * 1024))).toBeNull();
    expect(imageFileError(file("image/jpeg", 5 * 1024 * 1024 + 1))).toMatch(/5 MB/);
  });

  it("guards the upload route by method, origin and session", async () => {
    const origin = "https://livedocs.test";
    let actor: string | null = "editor";
    const handle = mediaHttp({
      origin: () => origin,
      session: async () => (actor ? { user: { id: actor } } : null),
      service: media,
    });
    const request = (method = "POST", from = origin) =>
      new Request(`${origin}/api/articles/${id}/images`, { method, headers: { Origin: from } });
    expect((await handle(request("GET"), id)).status).toBe(405);
    expect((await handle(request("POST", "https://evil.test"), id)).status).toBe(403);
    actor = null;
    expect((await handle(request(), id)).status).toBe(401);
    actor = "viewer";
    expect((await handle(request(), id)).status).toBe(403);
    actor = "editor";
    expect((await handle(request(), "bad")).status).toBe(400);
    const response = await handle(request(), id);
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const body = await response.json();
    expect(body.fields.signature).toBe("signed");
    expect(JSON.stringify(body)).not.toContain("secret");
    fake.configure(false);
    expect((await handle(request(), id)).status).toBe(503);
  });
});
