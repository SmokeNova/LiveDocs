import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { APIError } from "better-auth";
import type { AuthEmailKind } from "@/modules/auth/types";

/** Shared PostgreSQL limits. The caller passes an HMAC digest, never a raw address. */
export async function reserveAuthEmailRequest<TSchema extends Record<string, unknown>>(
  db: PgDatabase<PgQueryResultHKT, TSchema>,
  kind: AuthEmailKind | "invitation",
  recipientKey: string,
  now = Date.now(),
  extraBudgets: { key: string; max: number; window: number }[] = [],
) {
  const budgets = [
    { key: `auth-mail:${kind}:${recipientKey}:cooldown`, max: 1, window: 60_000 },
    { key: `auth-mail:${kind}:${recipientKey}:hour`, max: 3, window: 3_600_000 },
    {
      key: `auth-mail:day:${new Date(now).toISOString().slice(0, 10)}`,
      max: 80,
      window: 86_400_000,
    },
    {
      key: `auth-mail:month:${new Date(now).toISOString().slice(0, 7)}`,
      max: 2400,
      window: 31 * 86_400_000,
    },
    ...extraBudgets,
  ];
  await db.transaction(async (tx) => {
    for (const budget of budgets) {
      const result = await tx.execute(sql`
        insert into rate_limit (id, key, count, last_request) values (${randomUUID()}, ${budget.key}, 1, ${now})
        on conflict (key) do update set
          count = case when rate_limit.last_request <= ${now - budget.window} then 1 else rate_limit.count + 1 end,
          last_request = case when rate_limit.last_request <= ${now - budget.window} then ${now} else rate_limit.last_request end
        where rate_limit.last_request <= ${now - budget.window} or rate_limit.count < ${budget.max}
        returning id
      `);
      if (!(result as { rows: unknown[] }).rows.length)
        throw new APIError("TOO_MANY_REQUESTS", {
          code: "AUTH_EMAIL_RATE_LIMITED",
          message: "Too many email requests. Wait before trying again.",
        });
    }
    await tx.execute(
      sql`delete from rate_limit where key like 'auth-mail:day:%' and last_request < ${now - 2 * 86_400_000}`,
    );
    await tx.execute(
      sql`delete from rate_limit where key like 'auth-mail:month:%' and last_request < ${now - 62 * 86_400_000}`,
    );
  });
}
