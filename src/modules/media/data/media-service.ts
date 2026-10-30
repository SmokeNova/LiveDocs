import { and, count, eq, gt, inArray, isNotNull, isNull, lt, notInArray, or } from "drizzle-orm";
import type { JSONContent } from "@tiptap/core";
import {
  articleRepository,
  type ArticleDatabase,
} from "@/modules/articles/data/article-repository";
import { articleIdSchema } from "@/modules/articles/schemas";
import {
  DETACHED_IMAGE_TTL_MS,
  IMAGE_FORMATS,
  INCOMING_TRANSFORMATION,
  MAX_IMAGES_PER_ARTICLE,
  MAX_UPLOADS_PER_DAY,
  PENDING_UPLOAD_MS,
  UPLOAD_GRACE_MS,
} from "@/modules/media/constants";
import type { ImageUploadTicket, MediaGateway } from "@/modules/media/types";
import { imagePrefix, imagePublicId, referencedImageIds } from "@/modules/media/utils/image-paths";
import { requireCapability, resolveArticleAccess } from "@/modules/sharing/data/article-access";
import { articleImages } from "@/server/db/schema";
import { AppError } from "@/server/errors";

/**
 * Image uploads go from the browser straight to Cloudinary with parameters signed here, so bytes
 * never pass through our functions. Postgres records each upload for limits and cleanup; the
 * document itself holds only the delivery URL.
 */
export function mediaService(
  db: ArticleDatabase,
  media: MediaGateway,
  now = () => new Date(),
  hooks: {
    /** Copies the live document into the saved copy; true when that changed it. */
    refresh?: (articleId: string) => Promise<boolean>;
  } = {},
) {
  /** Reserves an image slot and signs a one-file upload into the article's folder. */
  function reserve(actorId: string, articleId: string): Promise<ImageUploadTicket> {
    return db.transaction(async (tx) => {
      // The row lock orders concurrent uploads, so the per-article limit holds.
      const { access } = await resolveArticleAccess(tx, articleId, actorId, { lock: true });
      requireCapability(access, "canEdit");
      // An image holds a slot while the saved copy shows it, or while it is a recent upload no
      // saved copy has shown yet. Once placed, removing it frees its slot at the next snapshot.
      const saved = await articleRepository(tx).readDocument(articleId);
      const shown = saved ? referencedImageIds(saved as JSONContent, articleId) : [];
      const recent = and(
        isNull(articleImages.placedAt),
        gt(articleImages.createdAt, new Date(now().getTime() - PENDING_UPLOAD_MS)),
      );
      const [inArticle] = await tx
        .select({ value: count() })
        .from(articleImages)
        .where(
          and(
            eq(articleImages.articleId, articleId),
            shown.length ? or(inArray(articleImages.id, shown), recent) : recent,
          ),
        );
      if (inArticle.value >= MAX_IMAGES_PER_ARTICLE)
        throw new AppError(
          429,
          "IMAGE_LIMIT",
          `An article can hold up to ${MAX_IMAGES_PER_ARTICLE} images. Remove one to add another.`,
        );
      const [today] = await tx
        .select({ value: count() })
        .from(articleImages)
        .where(
          and(
            eq(articleImages.uploadedBy, actorId),
            gt(articleImages.createdAt, new Date(now().getTime() - 86_400_000)),
          ),
        );
      if (today.value >= MAX_UPLOADS_PER_DAY)
        throw new AppError(
          429,
          "UPLOAD_LIMIT",
          `You can upload up to ${MAX_UPLOADS_PER_DAY} images a day. Try again tomorrow.`,
        );
      const [row] = await tx
        .insert(articleImages)
        .values({ articleId, uploadedBy: actorId, createdAt: now() })
        .returning({ id: articleImages.id });
      const params = {
        allowed_formats: IMAGE_FORMATS,
        // A reused signature can never replace an image someone already placed.
        overwrite: "false",
        public_id: imagePublicId(articleId, row.id),
        timestamp: String(Math.floor(now().getTime() / 1000)),
        transformation: INCOMING_TRANSFORMATION,
      };
      // Signing throws MEDIA_NOT_CONFIGURED before commit, so no slot is used up.
      const { cloudName, apiKey, signature } = media.signUpload(params);
      return {
        cloudName,
        publicId: params.public_id,
        uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        fields: { ...params, api_key: apiKey, signature },
      };
    });
  }

  return {
    async createUpload(actorId: string, input: unknown): Promise<ImageUploadTicket> {
      const articleId = articleIdSchema.parse(input);
      try {
        return await reserve(actorId, articleId);
      } catch (error) {
        // The saved copy trails the live document by a few seconds, so an image removed just now
        // can still count. A full article gets one more look against a fresh copy.
        if (!(error instanceof AppError) || error.code !== "IMAGE_LIMIT" || !hooks.refresh)
          throw error;
        if (!(await hooks.refresh(articleId).catch(() => false))) throw error;
        return reserve(actorId, articleId);
      }
    },

    /** Runs after the article row is gone. Failure leaves files nobody can reach, so it's logged. */
    async removeArticleImages(articleId: string) {
      if (!media.isConfigured()) return;
      try {
        await media.deleteByPrefix(imagePrefix(articleId));
      } catch {
        console.error("Could not delete an article's images. Remove its folder in Cloudinary.");
      }
    },

    /**
     * Called after a new snapshot is saved. Marks uploads the document no longer shows, un-marks
     * ones that came back (undo), and deletes images unused for longer than the grace period.
     */
    async sweep(articleId: string, content: JSONContent) {
      // Without Cloudinary there is nothing uploaded to track.
      if (!media.isConfigured()) return;
      const referenced = referencedImageIds(content, articleId);
      const time = now();
      const expired = await db.transaction(async (tx) => {
        if (referenced.length)
          await tx
            .update(articleImages)
            .set({ placedAt: time })
            .where(
              and(
                eq(articleImages.articleId, articleId),
                inArray(articleImages.id, referenced),
                isNull(articleImages.placedAt),
              ),
            );
        if (referenced.length)
          await tx
            .update(articleImages)
            .set({ detachedAt: null })
            .where(
              and(
                eq(articleImages.articleId, articleId),
                inArray(articleImages.id, referenced),
                isNotNull(articleImages.detachedAt),
              ),
            );
        await tx
          .update(articleImages)
          .set({ detachedAt: time })
          .where(
            and(
              eq(articleImages.articleId, articleId),
              isNull(articleImages.detachedAt),
              lt(articleImages.createdAt, new Date(time.getTime() - UPLOAD_GRACE_MS)),
              ...(referenced.length ? [notInArray(articleImages.id, referenced)] : []),
            ),
          );
        return tx
          .select({ id: articleImages.id })
          .from(articleImages)
          .where(
            and(
              eq(articleImages.articleId, articleId),
              lt(articleImages.detachedAt, new Date(time.getTime() - DETACHED_IMAGE_TTL_MS)),
            ),
          )
          .limit(100);
      });
      if (!expired.length) return;
      const ids = expired.map((row) => row.id);
      // Rows go only after Cloudinary confirms, so a failure is retried on the next snapshot.
      await media.deleteImages(ids.map((id) => imagePublicId(articleId, id)));
      await db.delete(articleImages).where(inArray(articleImages.id, ids));
    },
  };
}
