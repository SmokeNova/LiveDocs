import {
  articleRepository,
  type ArticleDatabase,
} from "@/modules/articles/data/article-repository";
import { validateDocument } from "@/modules/articles/data/validate-document";
import {
  articleIdSchema,
  articleListSchema,
  createArticleSchema,
  updateArticleSchema,
} from "@/modules/articles/schemas";
import { EMPTY_DOCUMENT, MAX_ARTICLES } from "@/modules/articles/constants";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { AppError } from "@/server/errors";

const notFound = () =>
  new AppError(404, "NOT_FOUND", "This article does not exist or is unavailable to your account.");

/** Every entry point supplies a database-validated actor; future grants extend this boundary. */
export function articleService(db: ArticleDatabase, actorId: string) {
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
      const article = await articleRepository(db).find(actorId, id);
      if (!article) throw notFound();
      return article;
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
        return (await repo.find(actorId, id))!;
      });
    },
    async update(inputId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const values = updateArticleSchema.parse(input);
      return db.transaction(async (tx) => {
        const repo = articleRepository(tx);
        const current = await repo.find(actorId, id, true);
        if (!current) throw notFound();
        if (current.revision !== values.revision)
          throw new AppError(
            409,
            "REVISION_CONFLICT",
            "This article changed in another tab. Download your draft, then load the latest version.",
          );
        if (current.documentMode !== "local")
          throw new AppError(
            409,
            "COLLABORATIVE_DOCUMENT",
            "This document is managed by collaboration. Reload to use the collaborative editor.",
          );
        if (values.content !== undefined) {
          const content = validateDocument(values.content);
          const { text } = documentInsights(content);
          await repo.updateDocument(id, content, text);
        }
        await repo.updateMetadata(actorId, id, values.title ?? current.title);
        return (await repo.find(actorId, id))!;
      });
    },
    async delete(input: unknown) {
      const id = articleIdSchema.parse(input);
      const deleted = await articleRepository(db).remove(actorId, id);
      if (!deleted.length) throw notFound();
    },
  };
}
