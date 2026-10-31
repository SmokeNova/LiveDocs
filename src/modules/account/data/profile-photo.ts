import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import {
  AVATAR_DELIVERY_TRANSFORMATION,
  AVATAR_FOLDER,
  AVATAR_INCOMING_TRANSFORMATION,
} from "@/modules/account/constants";
import { IMAGE_FORMATS } from "@/modules/media/constants";
import type { ImageUploadTicket, MediaGateway } from "@/modules/media/types";
import { user } from "@/server/db/auth-schema";
import { AppError } from "@/server/errors";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const photoInput = z.object({ src: z.string().max(2048) }).strict();
// Cloudinary accepts a signed upload for an hour, so a younger unsaved file may still be on its way
// to being saved from another tab.
const UPLOAD_TICKET_MS = 60 * 60 * 1000;

/** The folder holding one person's photos. */
export const avatarPrefix = (userId: string) => `${AVATAR_FOLDER}/${userId}/`;

/** The public ID behind one of this person's photo URLs, or null if it isn't one. */
export function avatarPublicId(src: string, cloudName: string, userId: string) {
  const match = new RegExp(
    `^https://res\\.cloudinary\\.com/${escape(cloudName)}/image/upload/${escape(AVATAR_DELIVERY_TRANSFORMATION)}/v\\d{1,12}/(${escape(avatarPrefix(userId))}${UUID})$`,
  ).exec(src);
  return match ? match[1] : null;
}

/**
 * Profile photos go from the browser straight to Cloudinary, signed here into the person's own
 * folder. Saving accepts only a URL for that folder in our cloud, so a photo can't point anywhere
 * else; the previous photo is deleted once the new one is saved.
 */
export function profilePhotoService<TSchema extends Record<string, unknown>>(
  db: PgDatabase<PgQueryResultHKT, TSchema>,
  media: MediaGateway,
  now = () => new Date(),
) {
  async function current(userId: string) {
    const [row] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
    return row?.image ?? null;
  }
  /**
   * Deletes the photo that was just replaced, and uploads that were never saved once their ticket
   * has expired. The photo in use is always kept.
   */
  async function tidy(userId: string, keep: string | null, previous: string | null) {
    if (!media.isConfigured()) return;
    try {
      const id = (src: string | null) =>
        src ? avatarPublicId(src, media.cloudName(), userId) : null;
      const [kept, replaced] = [id(keep), id(previous)];
      const expired = now().getTime() - UPLOAD_TICKET_MS;
      const unused = (await media.listByPrefix(avatarPrefix(userId)))
        .filter((file) => file.publicId !== kept)
        .filter((file) => file.publicId === replaced || file.createdAt.getTime() < expired)
        .map((file) => file.publicId);
      if (unused.length) await media.deleteImages(unused);
    } catch {
      // The new photo is saved; unused files in the person's folder go with their account.
      console.error("Could not delete unused profile photos. They're removed with the account.");
    }
  }
  return {
    createUpload(userId: string): ImageUploadTicket {
      const params = {
        allowed_formats: IMAGE_FORMATS,
        overwrite: "false",
        public_id: `${avatarPrefix(userId)}${randomUUID()}`,
        timestamp: String(Math.floor(now().getTime() / 1000)),
        transformation: AVATAR_INCOMING_TRANSFORMATION,
      };
      const { cloudName, apiKey, signature } = media.signUpload(params);
      return {
        cloudName,
        publicId: params.public_id,
        uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        fields: { ...params, api_key: apiKey, signature },
      };
    },
    async save(userId: string, input: unknown) {
      const { src } = photoInput.parse(input);
      if (!avatarPublicId(src, media.cloudName(), userId))
        throw new AppError(400, "INVALID_PHOTO", "Upload the photo from LiveDocs settings.");
      const previous = await current(userId);
      await db.update(user).set({ image: src, updatedAt: now() }).where(eq(user.id, userId));
      await tidy(userId, src, previous);
      return { image: src };
    },
    async remove(userId: string) {
      const previous = await current(userId);
      await db.update(user).set({ image: null, updatedAt: now() }).where(eq(user.id, userId));
      await tidy(userId, null, previous);
      return { image: null };
    },
    /** After the account is gone: every photo it ever uploaded, in one call. */
    async removeAll(userId: string) {
      if (!media.isConfigured()) return;
      try {
        await media.deleteByPrefix(avatarPrefix(userId));
      } catch {
        console.error("Could not delete a deleted account's photos. Remove its avatars folder.");
      }
    },
  };
}
