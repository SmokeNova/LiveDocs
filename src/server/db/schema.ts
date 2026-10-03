import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { JSONContent } from "@tiptap/core";

import { user } from "@/server/db/auth-schema";

/** Application preferences stay separate from Better Auth's identity schema. */
export const userProfile = pgTable("user_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  spellcheck: boolean("spellcheck").notNull().default(true),
  editorWidth: text("editor_width", { enum: ["comfortable", "wide"] })
    .notNull()
    .default("comfortable"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Untitled"),
    revision: integer("revision").notNull().default(1),
    documentMode: text("document_mode", { enum: ["local", "collaborative"] })
      .notNull()
      .default("local"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("articles_owner_updated_idx").on(table.ownerId, table.updatedAt, table.id),
    index("articles_owner_created_idx").on(table.ownerId, table.createdAt, table.id),
    check("articles_title_length", sql`char_length(${table.title}) between 1 and 200`),
    check("articles_revision_positive", sql`${table.revision} > 0`),
    check("articles_document_mode", sql`${table.documentMode} in ('local', 'collaborative')`),
  ],
);

/** Portable document; the local writer must be retired when CRDT ownership begins. */
export const articleDocuments = pgTable(
  "article_documents",
  {
    articleId: uuid("article_id")
      .primaryKey()
      .references(() => articles.id, { onDelete: "cascade" }),
    content: jsonb("content").$type<JSONContent>().notNull(),
    text: text("content_text").notNull().default(""),
    excerpt: text("excerpt").notNull().default(""),
  },
  (table) => [
    check(
      "article_documents_root",
      sql`jsonb_typeof(${table.content}) = 'object' and ${table.content}->>'type' = 'doc'`,
    ),
    check("article_documents_size", sql`octet_length(${table.content}::text) <= 262144`),
  ],
);
