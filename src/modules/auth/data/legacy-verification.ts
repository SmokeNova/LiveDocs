import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { user } from "@/server/db/auth-schema";
import type { ArticleDatabase } from "@/modules/articles/data/article-repository";

export const legacyManifestSchema = z
  .object({
    target: z.string().min(1),
    cutoff: z.iso.datetime(),
    ids: z.array(z.string().min(1)).min(1).max(1000),
  })
  .strict();
/** This one-time operation only accepts a frozen, reviewed ID manifest. It is never used at signup. */
export async function backfillLegacyVerification(db: ArticleDatabase, input: unknown) {
  const manifest = legacyManifestSchema.parse(input);
  return db.transaction(async (tx) =>
    tx
      .update(user)
      .set({ emailVerified: true, updatedAt: new Date() })
      .where(
        and(
          inArray(user.id, manifest.ids),
          sql`${user.createdAt} < (${manifest.cutoff}::timestamptz at time zone 'UTC')`,
          eq(user.emailVerified, false),
        ),
      )
      .returning({ id: user.id }),
  );
}
