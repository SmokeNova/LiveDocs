import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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
