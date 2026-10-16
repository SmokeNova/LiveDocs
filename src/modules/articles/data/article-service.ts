import {
  articleRepository,
  type ArticleDatabase,
} from "@/modules/articles/data/article-repository";
import {
  articleIdSchema,
  articleListSchema,
  createArticleSchema,
  updateArticleSchema,
} from "@/modules/articles/schemas";
import { EMPTY_DOCUMENT, MAX_ARTICLES } from "@/modules/articles/constants";
import { AppError } from "@/server/errors";
import {
  resolveArticleAccess,
  requireCapability,
  accessCapabilities,
} from "@/modules/sharing/data/article-access";

const notFound = () =>
  new AppError(404, "NOT_FOUND", "This article does not exist or is unavailable to your account.");

/** Every entry point supplies a database-validated actor; future grants extend this boundary. */
export function articleService(
  db: ArticleDatabase,
  actorId: string,
  hooks: { afterDelete?: (id: string) => Promise<void> } = {},
) {
  if (!actorId) throw new AppError(401, "UNAUTHENTICATED", "Sign in to access your articles.");
  return {
    async list(input: unknown) {
      const options = articleListSchema.parse(input);
      return db.transaction((tx) => articleRepository(tx).list(actorId, options), {
        isolationLevel: "repeatable read",
        accessMode: "read only",
      });
    },
    async detail(input: unknown) {
      const id = articleIdSchema.parse(input);
      return db.transaction(
        async (tx) => {
          const { access } = await resolveArticleAccess(tx, id, actorId);
          const article = await articleRepository(tx).find(id, access);
          if (!article) throw notFound();
          return article;
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
      );
    },
    async create(input: unknown) {
      const values = createArticleSchema.parse(input);
      return db.transaction(async (tx) => {
        const repo = articleRepository(tx);
        await repo.lockOwner(actorId);
        if ((await repo.countOwned(actorId)) >= MAX_ARTICLES)
          throw new AppError(
            429,
            "ARTICLE_LIMIT",
            `You can keep up to ${MAX_ARTICLES} articles. Delete one to create another.`,
          );
        const id = await repo.insert(actorId, values.title, EMPTY_DOCUMENT);
        return (await repo.find(id, accessCapabilities("Owner", "owner", true)))!;
      });
    },
    /** Titles are metadata: the last rename wins. Bodies are written only by collaboration. */
    async update(inputId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const values = updateArticleSchema.parse(input);
      return db.transaction(async (tx) => {
        const repo = articleRepository(tx);
        const { access } = await resolveArticleAccess(tx, id, actorId, { lock: true });
        requireCapability(access, "canEdit");
        await repo.updateMetadata(id, values.title);
        return (await repo.find(id, access))!;
      });
    },
    async delete(input: unknown) {
      const id = articleIdSchema.parse(input);
      await db.transaction(async (tx) => {
        const { access } = await resolveArticleAccess(tx, id, actorId, { lock: true });
        requireCapability(access, "canDelete");
        await articleRepository(tx).remove(actorId, id);
      });
      await hooks.afterDelete?.(id);
    },
  };
}
