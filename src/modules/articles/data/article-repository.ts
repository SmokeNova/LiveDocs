import { and, asc, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { articles, articleDocuments, articleShares } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import type { ArticleDetail, ArticleList, ArticleListOptions } from "@/modules/articles/types";
import type { JSONContent } from "@tiptap/core";
import type { ArticleAccess } from "@/modules/sharing/types";
import type { AvatarPerson } from "@/modules/collaboration/types";
import { presenceColorIndex } from "@/modules/collaboration/utils/presence";
import { shownPhoto } from "@/modules/account/data/shown-photo";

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
  ownerName: user.name,
};

export function articleDetail(row: {
  id: string;
  title: string;
  revision: number;
  createdAt: Date;
  updatedAt: Date;
  content: ArticleDetail["content"];
  documentMode: ArticleDetail["documentMode"];
  ownerName: string;
}): Omit<ArticleDetail, "access"> {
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
    async updateMetadata(id: string, title: string) {
      await db
        .update(articles)
        .set({ title, revision: sql`${articles.revision} + 1`, updatedAt: new Date() })
        .where(eq(articles.id, id));
    },
    /** Marks a content change made outside the title, such as a collaboration snapshot. */
    async touch(id: string) {
      await db
        .update(articles)
        .set({ revision: sql`${articles.revision} + 1`, updatedAt: new Date() })
        .where(eq(articles.id, id));
    },
    async lockArticle(id: string) {
      const [row] = await db
        .select({ documentMode: articles.documentMode })
        .from(articles)
        .where(eq(articles.id, id))
        .for("update");
      return row;
    },
    async readDocument(id: string) {
      const [row] = await db
        .select({ content: articleDocuments.content })
        .from(articleDocuments)
        .where(eq(articleDocuments.articleId, id));
      return row?.content;
    },
    async setDocumentMode(id: string, documentMode: "local" | "collaborative") {
      await db.update(articles).set({ documentMode }).where(eq(articles.id, id));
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
    async find(id: string, access: ArticleAccess) {
      const query = db
        .select(selection)
        .from(articles)
        .innerJoin(articleDocuments, eq(articles.id, articleDocuments.articleId))
        .innerJoin(user, eq(user.id, articles.ownerId))
        .where(eq(articles.id, id));
      const [row] = await query;
      return row ? { ...articleDetail(row), access } : null;
    },
    async list(ownerId: string, options: ArticleListOptions): Promise<ArticleList> {
      /** Everyone with access to each listed article except the viewer: owner first, then members. */
      async function collaboratorsOf(ids: string[], viewerId: string) {
        const people = new Map<string, AvatarPerson[]>();
        if (!ids.length) return people;
        const [owners, members] = await Promise.all([
          db
            .select({ articleId: articles.id, id: user.id, name: user.name, image: user.image })
            .from(articles)
            .innerJoin(user, eq(user.id, articles.ownerId))
            .where(inArray(articles.id, ids)),
          db
            .select({
              articleId: articleShares.articleId,
              id: user.id,
              name: user.name,
              image: user.image,
            })
            .from(articleShares)
            .innerJoin(
              user,
              and(eq(user.id, articleShares.recipientId), eq(user.emailVerified, true)),
            )
            .where(and(inArray(articleShares.articleId, ids), eq(articleShares.state, "active")))
            .orderBy(asc(articleShares.activatedAt), asc(user.id)),
        ]);
        for (const row of [...owners, ...members]) {
          if (row.id === viewerId) continue;
          const list = people.get(row.articleId) ?? [];
          list.push({
            id: row.id,
            name: row.name,
            image: shownPhoto(row.image, row.id),
            colorIndex: presenceColorIndex(row.id),
          });
          people.set(row.articleId, list);
        }
        return people;
      }
      const owned = eq(articles.ownerId, ownerId);
      const granted = sql`exists (select 1 from article_shares s inner join "user" u on u.id = s.recipient_id and u.email_verified = true where s.article_id = ${articles.id} and s.recipient_id = ${ownerId} and s.state = 'active')`;
      const pattern = `%${options.q.replace(/[\\%_]/g, "\\$&")}%`;
      const condition = and(
        options.scope === "mine"
          ? owned
          : options.scope === "shared"
            ? and(sql`not (${owned})`, granted)
            : or(owned, granted),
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
          mine: sql<boolean>`${owned}`,
          role: sql<
            "Owner" | "Editor" | "Viewer"
          >`case when ${owned} then 'Owner' else (select s.role from article_shares s where s.article_id = ${articles.id} and s.recipient_id = ${ownerId} and s.state = 'active') end`,
        })
        .from(articles)
        .innerJoin(articleDocuments, eq(articles.id, articleDocuments.articleId))
        .where(condition)
        .orderBy(order(column), order(articles.id))
        .limit(options.pageSize)
        .offset((page - 1) * options.pageSize);
      const people = await collaboratorsOf(
        rows.map((row) => row.id),
        ownerId,
      );
      return {
        asOf: new Date().toISOString(),
        items: rows.map((row) => ({
          ...row,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          collaborators: people.get(row.id) ?? [],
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
