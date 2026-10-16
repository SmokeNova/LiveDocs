import { articleIdSchema } from "@/modules/articles/schemas";
import {
  articleRepository,
  type ArticleDatabase,
} from "@/modules/articles/data/article-repository";
import {
  requireCapability,
  resolveArticleAccess,
  unavailable,
} from "@/modules/sharing/data/article-access";
import { documentInsights } from "@/modules/editor/utils/document-insights";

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
    async download(input: unknown) {
      let article = await read(input, true);
      // A stale snapshot is still a valid download, so a failed refresh never blocks it.
      if (await refresh?.(article.id).catch(() => false)) article = await read(input, true);
      const text = `${article.title}\n\n${documentInsights(article.content).text}\n`;
      const filename =
        article.title
          .normalize("NFKD")
          .replace(/[^a-zA-Z0-9 _-]/g, "")
          .trim()
          .slice(0, 80) || "article";
      return new Response(text, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}.txt"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Robots-Tag": "noindex, nofollow",
          Vary: "Cookie",
        },
      });
    },
  };
}
