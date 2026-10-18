import { createHash } from "node:crypto";
import { and, asc, eq, inArray, like, ne, or, sql } from "drizzle-orm";
import type { ArticleDatabase } from "@/modules/articles/data/article-repository";
import type { RoomAccessControl } from "@/modules/collaboration/data/room-access";
import { articles, articleShares } from "@/server/db/schema";
import { rateLimit, user, verification } from "@/server/db/auth-schema";

// Liveblocks and Cloudinary calls per batch, so a large account doesn't burst either API.
const CLEANUP_BATCH = 5;
// Better Auth's email OTP identifiers are `<type>-otp-<email>`.
const OTP_TYPES = ["email-verification", "sign-in", "forget-password"];

/**
 * Removes everything an account holds before Better Auth deletes the user row, which cascades to
 * sessions, credentials, the profile and notifications. Running it again finishes a partial run.
 */
export function accountDeletion(
  db: ArticleDatabase,
  deps: {
    rooms: Pick<RoomAccessControl, "restrict" | "announce">;
    /** Best effort: deletes an article's live room and uploaded images. */
    removeArticle: (articleId: string) => Promise<void>;
  },
) {
  return {
    async deleteData(userId: string) {
      const { owned, shared } = await db.transaction(async (tx) => {
        // Holding the user row stops a new article being created mid-deletion.
        const [account] = await tx
          .select({ email: user.email })
          .from(user)
          .where(eq(user.id, userId))
          .for("update");
        if (!account) return { owned: [], shared: [] };
        const owned = await tx
          .select({ id: articles.id })
          .from(articles)
          .where(eq(articles.ownerId, userId));
        // Their access to other people's articles, invitations sent to their address (claimed or
        // not), and access that already ended.
        const rows = await tx
          .select({
            id: articleShares.id,
            articleId: articleShares.articleId,
            state: articleShares.state,
            recipientId: articleShares.recipientId,
          })
          .from(articleShares)
          .innerJoin(articles, eq(articles.id, articleShares.articleId))
          .where(
            and(
              ne(articles.ownerId, userId),
              or(eq(articleShares.recipientId, userId), eq(articleShares.email, account.email)),
            ),
          );
        const sharedIds = [...new Set(rows.map((row) => row.articleId))];
        let shared: { id: string; documentMode: "local" | "collaborative" }[] = [];
        if (sharedIds.length) {
          // Same lock order as owner changes and invitation claims, so they can't deadlock.
          shared = await tx
            .select({ id: articles.id, documentMode: articles.documentMode })
            .from(articles)
            .where(inArray(articles.id, sharedIds))
            .orderBy(asc(articles.id))
            .for("update");
          // As with revoking: narrow the live room first, and roll back if Liveblocks fails.
          for (const article of shared) {
            const active = rows.some(
              (row) =>
                row.articleId === article.id &&
                row.state === "active" &&
                row.recipientId === userId,
            );
            if (active && article.documentMode === "collaborative")
              await deps.rooms.restrict(article.id, userId, null);
          }
          await tx.delete(articleShares).where(
            inArray(
              articleShares.id,
              rows.map((row) => row.id),
            ),
          );
          // Owners' open share dialogs and editors see the change on their next check.
          await tx
            .update(articles)
            .set({ sharingRevision: sql`${articles.sharingRevision} + 1` })
            .where(inArray(articles.id, sharedIds));
        }
        // Their documents, shares, notifications and image rows go with them.
        await tx.delete(articles).where(eq(articles.ownerId, userId));
        await tx.delete(verification).where(
          or(
            eq(verification.value, userId),
            inArray(
              verification.identifier,
              OTP_TYPES.map((type) => `${type}-otp-${account.email}`),
            ),
          ),
        );
        // Request windows keyed by this account. Per-address mail cooldowns stay: they guard the
        // mailbox, not the account, and expire within the hour.
        const identity = createHash("sha256").update(userId).digest("hex");
        await tx
          .delete(rateLimit)
          .where(
            or(
              like(rateLimit.key, `sharing-http:${identity}:%`),
              like(rateLimit.key, `auth-mail:invitation-owner:${userId}:%`),
            ),
          );
        return { owned: owned.map((row) => row.id), shared };
      });
      const cleanup = [
        ...owned.map((id) => () => deps.removeArticle(id)),
        ...shared
          .filter((article) => article.documentMode === "collaborative")
          .map((article) => () => deps.rooms.announce(article.id, { type: "access" })),
      ];
      for (let start = 0; start < cleanup.length; start += CLEANUP_BATCH)
        await Promise.all(cleanup.slice(start, start + CLEANUP_BATCH).map((run) => run()));
      return { articles: owned.length };
    },
  };
}
