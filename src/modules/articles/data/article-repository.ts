import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { articles, articleDocuments } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import type { ArticleDetail, ArticleList, ArticleListOptions } from "@/modules/articles/types";
import type { JSONContent } from "@tiptap/core";

export type ArticleDatabase = PgDatabase<PgQueryResultHKT, Record<string, unknown>>;
export type ArticleTransaction = Parameters<Parameters<ArticleDatabase["transaction"]>[0]>[0];
type Handle = ArticleDatabase | ArticleTransaction;
const selection = {
  id: articles.id,
  title: articles.title,
  revision: articles.revision,
  createdAt: articles.createdAt,
  updatedAt: articles.updatedAt,
  content: articleDocuments.content,
  documentMode: articles.documentMode,
};

export function articleDetail(row: {
  id: string;
  title: string;
  revision: number;
  createdAt: Date;
  updatedAt: Date;
  content: ArticleDetail["content"];
  documentMode: ArticleDetail["documentMode"];
}): ArticleDetail {
  return { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}

export function articleRepository(db: Handle) {
  return {
    async insert(ownerId: string, title: string, content: JSONContent) {
      const [article] = await db
        .insert(articles)
        .values({ ownerId, title })
        .returning({ id: articles.id });
      await db.insert(articleDocuments).values({ articleId: article.id, content });
      return article.id;
    },
    async updateDocument(id: string, content: JSONContent, text: string) {
      await db
        .update(articleDocuments)
        .set({ content, text, excerpt: text.replace(/\s+/g, " ").trim().slice(0, 180) })
        .where(eq(articleDocuments.articleId, id));
    },
    async updateMetadata(ownerId: string, id: string, title: string) {
      await db
        .update(articles)
        .set({ title, revision: sql`${articles.revision} + 1`, updatedAt: new Date() })
        .where(and(eq(articles.id, id), eq(articles.ownerId, ownerId)));
    },
    async remove(ownerId: string, id: string) {
      return db
        .delete(articles)
        .where(and(eq(articles.id, id), eq(articles.ownerId, ownerId)))
        .returning({ id: articles.id });
    },
    async lockOwner(ownerId: string) {
      await db.select({ id: user.id }).from(user).where(eq(user.id, ownerId)).for("update");
    },
    async countOwned(ownerId: string) {
      const [row] = await db
        .select({ value: count() })
        .from(articles)
        .where(eq(articles.ownerId, ownerId));
      return row.value;
    },
    async find(ownerId: string, id: string, lock = false) {
      const query = db
        .select(selection)
        .from(articles)
        .innerJoin(articleDocuments, eq(articles.id, articleDocuments.articleId))
        .where(and(eq(articles.id, id), eq(articles.ownerId, ownerId)));
      const [row] = await (lock ? query.for("update", { of: articles }) : query);
      return row ? articleDetail(row) : null;
    },
    async list(ownerId: string, options: ArticleListOptions): Promise<ArticleList> {
      const owned = eq(articles.ownerId, ownerId);
      const pattern = `%${options.q.replace(/[\\%_]/g, "\\$&")}%`;
      const condition = and(
        owned,
        options.scope === "shared" ? sql`false` : undefined,
        options.q
          ? or(ilike(articles.title, pattern), ilike(articleDocuments.text, pattern))
          : undefined,
      );
      const [matched] = await db
        .select({ value: count() })
        .from(articles)
        .innerJoin(articleDocuments, eq(articles.id, articleDocuments.articleId))
        .where(condition);
      const [overall] = await db.select({ value: count() }).from(articles).where(owned);
      const pageCount = Math.max(1, Math.ceil(matched.value / options.pageSize));
      const page = Math.min(options.page, pageCount);
      const column =
        options.sort === "title"
          ? sql`lower(${articles.title})`
          : options.sort === "created"
            ? articles.createdAt
            : articles.updatedAt;
      const order = options.direction === "asc" ? asc : desc;
      const rows = await db
        .select({
          id: articles.id,
          title: articles.title,
          snippet: articleDocuments.excerpt,
          createdAt: articles.createdAt,
          updatedAt: articles.updatedAt,
        })
        .from(articles)
        .innerJoin(articleDocuments, eq(articles.id, articleDocuments.articleId))
        .where(condition)
        .orderBy(order(column), order(articles.id))
        .limit(options.pageSize)
        .offset((page - 1) * options.pageSize);
      return {
        asOf: new Date().toISOString(),
        items: rows.map((row) => ({
          ...row,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          mine: true,
          role: "Owner",
          collaborators: [],
          livePresence: null,
        })),
        total: matched.value,
        ownedTotal: overall.value,
        page,
        pageSize: options.pageSize,
        pageCount,
      };
    },
  };
}
