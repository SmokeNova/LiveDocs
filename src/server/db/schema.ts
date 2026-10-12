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
  uniqueIndex,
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
    sharingRevision: integer("sharing_revision").notNull().default(1),
    publicViewEnabled: boolean("public_view_enabled").notNull().default(false),
    allowViewerDownloads: boolean("allow_viewer_downloads").notNull().default(false),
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

export const articleShares = pgTable(
  "article_shares",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    recipientId: text("recipient_id").references(() => user.id, { onDelete: "cascade" }),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["Viewer", "Editor"] }).notNull(),
    state: text("state", { enum: ["pending", "active", "revoked"] }).notNull(),
    generation: integer("generation").notNull().default(1),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("shares_article_email_unique").on(t.articleId, t.email),
    uniqueIndex("shares_active_recipient_unique")
      .on(t.articleId, t.recipientId)
      .where(sql`${t.state} = 'active'`),
    index("shares_recipient_idx").on(t.recipientId, t.state, t.articleId),
    index("shares_pending_idx").on(t.email, t.state, t.expiresAt),
    check("shares_role", sql`${t.role} in ('Viewer','Editor')`),
    check("shares_state", sql`${t.state} in ('pending','active','revoked')`),
    check("shares_active_identity", sql`${t.state} <> 'active' or ${t.recipientId} is not null`),
    check("shares_generation", sql`${t.generation} > 0`),
    check("shares_normalized_email", sql`${t.email} = lower(btrim(${t.email}))`),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipientId: text("recipient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    shareId: uuid("share_id")
      .notNull()
      .references(() => articleShares.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["access_granted", "role_changed"] }).notNull(),
    eventKey: text("event_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("notifications_event_unique").on(t.eventKey),
    index("notifications_recipient_idx").on(t.recipientId, t.createdAt, t.id),
  ],
);

export const emailDeliveries = pgTable(
  "email_deliveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    shareId: uuid("share_id")
      .notNull()
      .references(() => articleShares.id, { onDelete: "cascade" }),
    generation: integer("generation").notNull(),
    recipient: text("recipient").notNull(),
    payload: jsonb("payload")
      .$type<{ subject: string; html: string; text: string; from: string }>()
      .notNull(),
    state: text("state", { enum: ["queued", "accepted", "failed", "unknown"] })
      .notNull()
      .default("queued"),
    attempts: integer("attempts").notNull().default(0),
    providerId: text("provider_id"),
    errorCode: text("error_code"),
    leaseId: uuid("lease_id"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    firstAttemptAt: timestamp("first_attempt_at", { withTimezone: true }),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("deliveries_share_idx").on(t.shareId, t.createdAt),
    check("deliveries_state", sql`${t.state} in ('queued','accepted','failed','unknown')`),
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
