import { articleIdSchema, exportFormatSchema } from "@/modules/articles/schemas";
import { exportArticle } from "@/modules/articles/utils/export/export-article";
import {
  articleRepository,
  type ArticleDatabase,
} from "@/modules/articles/data/article-repository";
import {
  requireCapability,
  resolveArticleAccess,
  unavailable,
} from "@/modules/sharing/data/article-access";

export function articleReaderService(
  db: ArticleDatabase,
  actorId: string | null,
  publicOnly = false,
  /** Brings the saved snapshot up to the live document before a download; false if unchanged. */
  refresh?: (id: string) => Promise<boolean>,
) {
  async function read(input: unknown, download = false) {
    const id = articleIdSchema.parse(input);
    return db.transaction(
      async (tx) => {
        const { access } = await resolveArticleAccess(tx, id, actorId, { publicOnly });
        if (download) requireCapability(access, "canDownload");
        const article = await articleRepository(tx).find(id, access);
        if (!article) throw unavailable();
        // Public transport returns only the approved projection, never internal revisions/policy/IDs.
        return {
          id: article.id,
          title: article.title,
          content: article.content,
          ownerName: article.ownerName,
          createdAt: article.createdAt,
          updatedAt: article.updatedAt,
          canDownload: access.canDownload,
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }
  return {
    read,
    async download(input: unknown, inputFormat?: unknown) {
      const format = exportFormatSchema.parse(inputFormat ?? undefined);
      let article = await read(input, true);
      // A stale snapshot is still a valid download, so a failed refresh never blocks it.
      if (await refresh?.(article.id).catch(() => false)) article = await read(input, true);
      const file = exportArticle(article, format);
      return new Response(file.body, {
        headers: {
          "Content-Type": file.contentType,
          "Content-Disposition": `attachment; filename="${file.filename}"`,
          // Saved HTML is opened as a file; if a browser ever renders this response, run no script.
          "Content-Security-Policy": "sandbox",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Robots-Tag": "noindex, nofollow",
          Vary: "Cookie",
        },
      });
    },
  };
}
