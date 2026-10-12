import { and, count, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { ArticleDatabase } from "@/modules/articles/data/article-repository";
import { articles, notifications } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import { resolveArticleAccess } from "@/modules/sharing/data/article-access";
import { articleIdSchema } from "@/modules/articles/schemas";
import { AppError } from "@/server/errors";
import type { NotificationList } from "@/modules/notifications/types";

export function notificationService(db: ArticleDatabase, actorId: string) {
  return {
    async list(input: unknown): Promise<NotificationList> {
      const requestedPage = z.coerce
        .number()
        .int()
        .min(1)
        .max(1000)
        .parse(input ?? 1);
      return db.transaction(
        async (tx) => {
          const [account] = await tx
            .select({ verified: user.emailVerified })
            .from(user)
            .where(eq(user.id, actorId));
          if (!account?.verified)
            throw new AppError(
              403,
              "VERIFY_EMAIL",
              "Verify your email before opening notifications.",
            );
          const owned = eq(notifications.recipientId, actorId);
          const [total] = await tx.select({ value: count() }).from(notifications).where(owned);
          const [unread] = await tx
            .select({ value: count() })
            .from(notifications)
            .where(and(owned, isNull(notifications.readAt)));
          const pageCount = Math.max(1, Math.ceil(total.value / 20));
          const page = Math.min(requestedPage, pageCount);
          const rows = await tx
            .select()
            .from(notifications)
            .where(owned)
            .orderBy(desc(notifications.createdAt), desc(notifications.id))
            .limit(20)
            .offset((page - 1) * 20);
          const items = await Promise.all(
            rows.map(async (n) => {
              let title: string | null = null;
              let role: NotificationList["items"][number]["role"] = null;
              try {
                const { access } = await resolveArticleAccess(tx, n.articleId, actorId);
                const [article] = await tx
                  .select({ title: articles.title })
                  .from(articles)
                  .where(eq(articles.id, n.articleId));
                title = article.title;
                role = access.role;
              } catch (error) {
                if (!(error instanceof AppError && error.status === 404)) throw error;
              }
              return {
                id: n.id,
                articleId: n.articleId,
                title,
                role,
                kind: n.kind,
                readAt: n.readAt?.toISOString() ?? null,
                createdAt: n.createdAt.toISOString(),
              };
            }),
          );
          return { items, unread: Math.min(1000, unread.value), page, pageCount };
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
      );
    },
    async markRead(input: unknown) {
      const id = articleIdSchema.parse(input);
      const [owned] = await db
        .select()
        .from(notifications)
        .where(and(eq(notifications.id, id), eq(notifications.recipientId, actorId)));
      if (!owned) throw new AppError(404, "NOT_FOUND", "This notification is unavailable.");
      await db
        .update(notifications)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(notifications.id, id),
            eq(notifications.recipientId, actorId),
            isNull(notifications.readAt),
          ),
        );
    },
  };
}
