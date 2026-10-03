import { eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import type { Account } from "@/modules/account/types";
import { accountSchema } from "@/modules/account/schemas";
import { user } from "@/server/db/auth-schema";
import { userProfile } from "@/server/db/schema";

/** The caller supplies the authenticated session ID, never a form-supplied ID. */
export function accountRepository<TSchema extends Record<string, unknown>>(
  db: PgDatabase<PgQueryResultHKT, TSchema>,
) {
  return {
    async load(userId: string): Promise<Account> {
      // Lazy repair is idempotent and avoids half-successful registration hooks.
      await db.insert(userProfile).values({ userId }).onConflictDoNothing();
      const [account] = await db
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          spellcheck: userProfile.spellcheck,
          editorWidth: userProfile.editorWidth,
        })
        .from(user)
        .innerJoin(userProfile, eq(user.id, userProfile.userId))
        .where(eq(user.id, userId));
      if (!account) throw new Error("Account does not exist");
      return account;
    },
    async save(userId: string, input: unknown) {
      const values = accountSchema.parse(input);
      await db.transaction(async (tx) => {
        await tx
          .update(user)
          .set({ name: values.name, updatedAt: new Date() })
          .where(eq(user.id, userId));
        await tx
          .insert(userProfile)
          .values({ userId, spellcheck: values.spellcheck, editorWidth: values.editorWidth })
          .onConflictDoUpdate({
            target: userProfile.userId,
            set: {
              spellcheck: values.spellcheck,
              editorWidth: values.editorWidth,
              updatedAt: new Date(),
            },
          });
      });
    },
  };
}
