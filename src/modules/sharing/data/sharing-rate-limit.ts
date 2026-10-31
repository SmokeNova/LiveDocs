import { createHash, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import type { ArticleDatabase } from "@/modules/articles/data/article-repository";
import { AppError } from "@/server/errors";

/** Bounded authenticated polling/mutations, separate from provider-message reservations. */
export async function reserveSharingRequest(
  db: ArticleDatabase,
  actorId: string,
  route: string,
  now = Date.now(),
  // Windows longer than a day would be pruned early below.
  {
    limit = 60,
    windowMs = 60_000,
    message = "Too many requests. Wait a minute and try again.",
  }: { limit?: number; windowMs?: number; message?: string } = {},
) {
  const identity = createHash("sha256").update(actorId).digest("hex");
  const key = `sharing-http:${identity}:${route}`;
  const result = await db.execute(sql`
    insert into rate_limit (id, key, count, last_request) values (${randomUUID()}, ${key}, 1, ${now})
    on conflict (key) do update set
      count = case when rate_limit.last_request <= ${now - windowMs} then 1 else rate_limit.count + 1 end,
      last_request = case when rate_limit.last_request <= ${now - windowMs} then ${now} else rate_limit.last_request end
    where rate_limit.last_request <= ${now - windowMs} or rate_limit.count < ${limit} returning count
  `);
  const [row] = (result as unknown as { rows: { count: number }[] }).rows;
  if (!row) throw new AppError(429, "REQUEST_LIMIT", message);
  // Prune stale windows only when this key starts a new window, not on every request.
  if (row.count !== 1) return;
  await db.execute(
    sql`delete from rate_limit where key like 'sharing-http:%' and last_request < ${now - 86400000}`,
  );
}
