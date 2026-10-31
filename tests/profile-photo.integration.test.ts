import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avatarPrefix,
  avatarPublicId,
  profilePhotoService,
} from "@/modules/account/data/profile-photo";
import { profilePhotoHttp } from "@/modules/account/data/profile-photo-http";
import { shownPhoto } from "@/modules/account/data/shown-photo";
import { PHOTO_UPLOADS_PER_DAY } from "@/modules/account/constants";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { avatarDeliveryUrl } from "@/modules/account/utils/avatar-url";
import type { MediaGateway } from "@/modules/media/types";
import { user } from "@/server/db/auth-schema";
import { AppError } from "@/server/errors";

function fakeCloudinary() {
  const deleted: string[] = [];
  const prefixes: string[] = [];
  // What's stored in the cloud, as Cloudinary would list it.
  const files: { publicId: string; createdAt: Date }[] = [];
  let configured = true;
  const notConfigured = () =>
    new AppError(503, "MEDIA_NOT_CONFIGURED", "Image uploads are not configured.");
  const gateway: MediaGateway = {
    isConfigured: () => configured,
    cloudName() {
      if (!configured) throw notConfigured();
      return "demo";
    },
    signUpload() {
      if (!configured) throw notConfigured();
      return { cloudName: "demo", apiKey: "key", signature: "signed" };
    },
    async listByPrefix(prefix) {
      return files.filter((file) => file.publicId.startsWith(prefix));
    },
    async deleteByPrefix(prefix) {
      prefixes.push(prefix);
    },
    async deleteImages(ids) {
      deleted.push(...ids);
      for (const id of ids)
        files.splice(
          files.findIndex((file) => file.publicId === id),
          1,
        );
    },
  };
  return {
    gateway,
    deleted,
    prefixes,
    files,
    configure: (value: boolean) => (configured = value),
  };
}

describe("Profile photos", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  let fake = fakeCloudinary();
  const photos = () =>
    profilePhotoService(db, fake.gateway, () => new Date("2026-10-31T12:00:00Z"));
  const imageOf = async (id: string) =>
    (await db.select({ image: user.image }).from(user).where(eq(user.id, id)))[0].image;
  const uploaded = (userId: string, version = 1793000000, at = "2026-10-31T11:59:00Z") => {
    const ticket = photos().createUpload(userId);
    fake.files.push({ publicId: ticket.publicId, createdAt: new Date(at) });
    return { ticket, src: avatarDeliveryUrl("demo", ticket.publicId, version) };
  };

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
  });
  beforeEach(async () => {
    fake = fakeCloudinary();
    await db.delete(user);
    await db.insert(user).values(
      ["writer", "other"].map((id) => ({
        id,
        name: id,
        email: `${id}@example.com`,
        emailVerified: true,
      })),
    );
  });
  afterAll(() => postgres.close());

  it("signs one upload into the person's own folder, never over an existing file", () => {
    const { ticket } = uploaded("writer");
    expect(ticket.publicId.startsWith(avatarPrefix("writer"))).toBe(true);
    expect(ticket.fields).toMatchObject({
      overwrite: "false",
      allowed_formats: "png,jpg,jpeg,webp,gif",
      transformation: "c_limit,w_1024,h_1024",
      signature: "signed",
    });
    expect(uploaded("writer").ticket.publicId).not.toBe(ticket.publicId);
  });

  it("saves only this person's photo in our cloud, and deletes the one it replaces", async () => {
    const first = uploaded("writer");
    await photos().save("writer", { src: first.src });
    expect(await imageOf("writer")).toBe(first.src);
    for (const src of [
      uploaded("other").src,
      first.src.replace("res.cloudinary.com/demo", "res.cloudinary.com/elsewhere"),
      first.src.replace("c_fill,g_face", "c_scale"),
      "https://example.com/me.png",
      `${first.src}?x=1`,
    ])
      await expect(photos().save("writer", { src })).rejects.toMatchObject({
        code: "INVALID_PHOTO",
      });
    await expect(photos().save("writer", { src: first.src, extra: 1 })).rejects.toThrow();
    expect(await imageOf("writer")).toBe(first.src);

    const second = uploaded("writer", 1793000001);
    await photos().save("writer", { src: second.src });
    expect(await imageOf("writer")).toBe(second.src);
    expect(fake.deleted).toEqual([first.ticket.publicId]);
    expect(avatarPublicId(second.src, "demo", "writer")).toBe(second.ticket.publicId);
  });

  it("removes a photo, and an account's whole folder after it's deleted", async () => {
    const photo = uploaded("writer");
    await photos().save("writer", { src: photo.src });
    await photos().remove("writer");
    expect(await imageOf("writer")).toBeNull();
    expect(fake.deleted).toEqual([photo.ticket.publicId]);
    await photos().removeAll("writer");
    expect(fake.prefixes).toEqual([avatarPrefix("writer")]);
    fake.configure(false);
    await photos().removeAll("writer");
    expect(fake.prefixes).toHaveLength(1);
  });

  it("deletes unsaved uploads once their ticket expires, never one that may still be saved", async () => {
    const stale = uploaded("writer", 1, "2026-10-31T10:30:00Z");
    const recent = uploaded("writer", 1, "2026-10-31T11:30:00Z");
    const others = uploaded("other", 1, "2026-10-31T09:00:00Z");
    const photo = uploaded("writer");
    await photos().save("writer", { src: photo.src });
    expect(fake.deleted).toEqual([stale.ticket.publicId]);
    // The other tab saves its upload later; it's still there.
    await photos().save("writer", { src: recent.src });
    expect(fake.deleted).toEqual([stale.ticket.publicId, photo.ticket.publicId]);
    expect(fake.files.map((file) => file.publicId)).toEqual([
      recent.ticket.publicId,
      others.ticket.publicId,
    ]);
    // A listing failure never fails the save.
    fake.gateway.listByPrefix = async () => {
      throw new Error("offline");
    };
    const next = uploaded("writer");
    await expect(photos().save("writer", { src: next.src })).resolves.toEqual({ image: next.src });
  });

  it("caps new uploads per person per day", async () => {
    const day = 86_400_000;
    const reserve = (actor: string, at: number) =>
      reserveSharingRequest(db, actor, "profile-photo-upload", at, {
        limit: PHOTO_UPLOADS_PER_DAY,
        windowMs: day,
        message: "Try again tomorrow.",
      });
    for (let n = 0; n < PHOTO_UPLOADS_PER_DAY; n++) await reserve("writer", 1_000_000 + n);
    await expect(reserve("writer", 1_000_000 + day - 1)).rejects.toMatchObject({
      status: 429,
      message: "Try again tomorrow.",
    });
    await reserve("other", 1_000_000);
    await reserve("writer", 1_000_000 + day);
  });

  describe("shown to other people", () => {
    afterEach(() => vi.unstubAllEnvs());

    it("only when it's the person's own upload in our cloud", () => {
      vi.stubEnv("CLOUDINARY_URL", "cloudinary://key:secret@demo");
      const { src } = uploaded("writer");
      expect(shownPhoto(src, "writer")).toBe(src);
      expect(shownPhoto(src, "other")).toBeNull();
      expect(shownPhoto("https://tracker.example/p.png", "writer")).toBeNull();
      expect(shownPhoto(src.replace("/demo/", "/elsewhere/"), "writer")).toBeNull();
      expect(shownPhoto(src.toUpperCase(), "writer")).toBeNull();
      expect(shownPhoto(null, "writer")).toBeNull();
      vi.stubEnv("CLOUDINARY_URL", "");
      expect(shownPhoto(src, "writer")).toBeNull();
    });
  });

  it("guards the route by method, origin and session, for the signed-in person only", async () => {
    const origin = "https://livedocs.test";
    let actor: string | null = "writer";
    const handle = profilePhotoHttp({
      origin: () => origin,
      session: async () => (actor ? { user: { id: actor } } : null),
      service: photos,
    });
    const request = (method: string, body?: unknown, from = origin) =>
      new Request(`${origin}/api/account/photo`, {
        method,
        headers: { Origin: from, "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    expect((await handle(request("GET"))).status).toBe(405);
    expect((await handle(request("POST", undefined, "https://evil.test"))).status).toBe(403);
    actor = null;
    expect((await handle(request("POST"))).status).toBe(401);
    actor = "writer";
    const ticket = await handle(request("POST"));
    expect(ticket.status).toBe(201);
    expect(ticket.headers.get("cache-control")).toContain("no-store");
    const { publicId } = await ticket.json();
    const src = avatarDeliveryUrl("demo", publicId, 1);
    expect((await handle(request("PUT", { src: uploaded("other").src }))).status).toBe(400);
    expect((await (await handle(request("PUT", { src }))).json()).image).toBe(src);
    expect((await (await handle(request("DELETE"))).json()).image).toBeNull();
    fake.configure(false);
    expect((await handle(request("POST"))).status).toBe(503);
  });
});
