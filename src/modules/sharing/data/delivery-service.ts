import { randomUUID } from "node:crypto";
import { and, eq, sql, inArray, asc, desc } from "drizzle-orm";
import type { ArticleDatabase } from "@/modules/articles/data/article-repository";
import { articleShares, emailDeliveries } from "@/server/db/schema";

export type InvitationSender = (
  payload: (typeof emailDeliveries.$inferSelect)["payload"],
  recipient: string,
  key: string,
) => Promise<{ state: "accepted" | "failed" | "unknown"; providerId?: string }>;
/** A persisted lease and immutable payload/key survive a lost response without duplicate retries. */
export async function deliverInvitation(
  db: ArticleDatabase,
  id: string,
  send: InvitationSender,
  now = new Date(),
) {
  const leaseId = randomUUID();
  const event = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(emailDeliveries)
      .where(eq(emailDeliveries.id, id))
      .for("update");
    if (
      !row ||
      row.state === "accepted" ||
      row.attempts >= 3 ||
      (row.leaseUntil && row.leaseUntil > now)
    )
      return null;
    if (row.lastAttemptAt && now.getTime() - row.lastAttemptAt.getTime() < 60_000) return null;
    // Twenty-three hours leaves a margin inside the provider's 24-hour deduplication window.
    if (row.firstAttemptAt && now.getTime() - row.firstAttemptAt.getTime() >= 23 * 3_600_000)
      return null;
    const [share] = await tx.select().from(articleShares).where(eq(articleShares.id, row.shareId));
    if (
      !share ||
      share.state === "revoked" ||
      share.generation !== row.generation ||
      (share.state === "pending" && share.expiresAt <= now)
    )
      return null;
    await tx
      .update(emailDeliveries)
      .set({
        leaseId,
        leaseUntil: new Date(now.getTime() + 30_000),
        firstAttemptAt: row.firstAttemptAt ?? now,
        lastAttemptAt: now,
        attempts: sql`${emailDeliveries.attempts} + 1`,
        state: "unknown",
      })
      .where(eq(emailDeliveries.id, id));
    return row;
  });
  if (!event) return;
  let result: Awaited<ReturnType<InvitationSender>>;
  try {
    result = await send(event.payload, event.recipient, `livedocs-invitation-${id}`);
  } catch {
    result = { state: "unknown" };
  }
  await db
    .update(emailDeliveries)
    .set({
      state: result.state,
      providerId: result.providerId ?? null,
      errorCode: result.state === "accepted" ? null : "DELIVERY_UNCONFIRMED",
      leaseId: null,
      leaseUntil: null,
    })
    .where(and(eq(emailDeliveries.id, id), eq(emailDeliveries.leaseId, leaseId)));
}
export async function latestDeliveries(db: ArticleDatabase, shareIds: string[]) {
  const rows = shareIds.length
    ? await db
        .selectDistinctOn([emailDeliveries.shareId], {
          shareId: emailDeliveries.shareId,
          state: emailDeliveries.state,
          attempts: emailDeliveries.attempts,
          firstAttemptAt: emailDeliveries.firstAttemptAt,
          generation: emailDeliveries.generation,
        })
        .from(emailDeliveries)
        .where(inArray(emailDeliveries.shareId, shareIds))
        .orderBy(
          asc(emailDeliveries.shareId),
          desc(emailDeliveries.createdAt),
          desc(emailDeliveries.id),
        )
    : [];
  return new Map(rows.map((row) => [row.shareId, row] as const));
}
