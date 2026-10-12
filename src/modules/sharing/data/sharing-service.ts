import { createHash } from "node:crypto";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { APIError } from "better-auth";
import { articles, articleShares, emailDeliveries, notifications } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import type {
  ArticleDatabase,
  ArticleTransaction,
} from "@/modules/articles/data/article-repository";
import { articleIdSchema } from "@/modules/articles/schemas";
import { resolveArticleAccess, requireCapability } from "@/modules/sharing/data/article-access";
import { invitationEmail } from "@/modules/sharing/data/invitation-email";
import {
  inviteSchema,
  policySchema,
  roleSchema,
  sharingRevisionSchema,
} from "@/modules/sharing/schemas";
import { reserveAuthEmailRequest } from "@/modules/auth/data/auth-email-budget";
import { AppError } from "@/server/errors";
import type { InvitationStatus, SharingState } from "@/modules/sharing/types";
import { latestDeliveries } from "@/modules/sharing/data/delivery-service";

type MailConfiguration = () => { origin: string; from: string };
const expired = (s: typeof articleShares.$inferSelect, now: Date) =>
  s.state === "pending" && s.expiresAt <= now;
export function sharingService(
  db: ArticleDatabase,
  actorId: string,
  mailConfiguration: MailConfiguration,
) {
  async function owner(tx: ArticleTransaction, id: string, revision?: number) {
    const result = await resolveArticleAccess(tx, id, actorId, { lock: true });
    requireCapability(result.access, "canManageSharing");
    if (revision !== undefined && result.policy.sharingRevision !== revision)
      throw new AppError(
        409,
        "SHARING_CONFLICT",
        "Sharing changed in another tab. Reload these settings and try again.",
      );
    return result.policy;
  }
  async function advance(tx: ArticleTransaction, id: string) {
    await tx
      .update(articles)
      .set({ sharingRevision: sql`${articles.sharingRevision} + 1` })
      .where(eq(articles.id, id));
  }
  async function notify(
    tx: ArticleTransaction,
    share: typeof articleShares.$inferSelect,
    kind: "access_granted" | "role_changed",
    revision: number,
  ) {
    if (!share.recipientId || share.state !== "active") return;
    await tx
      .insert(notifications)
      .values({
        recipientId: share.recipientId,
        articleId: share.articleId,
        shareId: share.id,
        kind,
        eventKey: `${share.id}:${share.generation}:${kind}:${revision}`,
      })
      .onConflictDoNothing();
  }
  async function message(
    tx: ArticleTransaction,
    policy: typeof articles.$inferSelect,
    share: typeof articleShares.$inferSelect,
  ) {
    const config = mailConfiguration();
    const now = Date.now();
    try {
      await reserveAuthEmailRequest(
        tx,
        "invitation",
        createHash("sha256").update(share.email).digest("hex"),
        now,
        [
          {
            key: `auth-mail:invitation-owner:${actorId}:${new Date(now).toISOString().slice(0, 10)}`,
            max: 20,
            window: 86_400_000,
          },
        ],
      );
    } catch (error) {
      if (error instanceof APIError)
        throw new AppError(
          429,
          "EMAIL_LIMIT",
          "Email limit reached. Wait before sending another invitation.",
        );
      throw error;
    }
    const [inviter] = await tx.select({ name: user.name }).from(user).where(eq(user.id, actorId));
    const [delivery] = await tx
      .insert(emailDeliveries)
      .values({
        articleId: policy.id,
        shareId: share.id,
        generation: share.generation,
        recipient: share.email,
        payload: invitationEmail({
          ...config,
          name: inviter.name,
          title: policy.title,
          role: share.role,
          shareId: share.id,
          expiresAt: share.expiresAt,
          pending: share.state === "pending",
        }),
      })
      .returning({ id: emailDeliveries.id });
    return delivery.id;
  }
  return {
    async state(inputId: unknown): Promise<SharingState> {
      const id = articleIdSchema.parse(inputId);
      return db.transaction(
        async (tx) => {
          const { policy, access } = await resolveArticleAccess(tx, id, actorId);
          requireCapability(access, "canManageSharing");
          const [person] = await tx
            .select({ name: user.name })
            .from(user)
            .where(eq(user.id, policy.ownerId));
          const rows = await tx
            .select()
            .from(articleShares)
            .where(and(eq(articleShares.articleId, id), sql`${articleShares.state} <> 'revoked'`))
            .orderBy(
              sql`case when ${articleShares.state} = 'active' then 0 when ${articleShares.expiresAt} > now() then 1 else 2 end`,
              asc(articleShares.createdAt),
            )
            .limit(100);
          const deliveries = await latestDeliveries(
            tx,
            rows.map((s) => s.id),
          );
          const shares = rows.map((s) => {
            const delivery = deliveries.get(s.id);
            return {
              id: s.id,
              email: s.email,
              role: s.role,
              state: expired(s, new Date()) ? ("expired" as const) : s.state,
              expiresAt: s.expiresAt.toISOString(),
              delivery: delivery?.state ?? null,
              canRetryEmail:
                !!delivery &&
                delivery.generation === s.generation &&
                !expired(s, new Date()) &&
                delivery.state !== "accepted" &&
                delivery.attempts < 3 &&
                (!delivery.firstAttemptAt ||
                  Date.now() - delivery.firstAttemptAt.getTime() < 23 * 3_600_000),
            };
          });
          return {
            revision: policy.sharingRevision,
            publicViewEnabled: policy.publicViewEnabled,
            allowViewerDownloads: policy.allowViewerDownloads,
            ownerName: person.name,
            shares,
          };
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
      );
    },
    async policy(inputId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const values = policySchema.parse(input);
      await db.transaction(async (tx) => {
        await owner(tx, id, values.revision);
        await tx
          .update(articles)
          .set({
            ...(values.publicViewEnabled === undefined
              ? {}
              : { publicViewEnabled: values.publicViewEnabled }),
            ...(values.allowViewerDownloads === undefined
              ? {}
              : { allowViewerDownloads: values.allowViewerDownloads }),
            sharingRevision: sql`${articles.sharingRevision} + 1`,
          })
          .where(eq(articles.id, id));
      });
    },
    async invite(inputId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const values = inviteSchema.parse(input);
      return db.transaction(async (tx) => {
        const policy = await owner(tx, id, values.revision);
        const [inviter] = await tx
          .select({ email: user.email })
          .from(user)
          .where(eq(user.id, actorId));
        if (inviter.email.trim().toLowerCase() === values.email)
          throw new AppError(400, "SELF_INVITE", "You already own this article.");
        const [existing] = await tx
          .select()
          .from(articleShares)
          .where(and(eq(articleShares.articleId, id), eq(articleShares.email, values.email)));
        const now = new Date();
        if (existing && existing.state !== "revoked" && !expired(existing, now)) {
          if (existing.role === values.role) return { deliveryId: null, shareId: existing.id };
          throw new AppError(
            409,
            "EXISTING_SHARE",
            "This address already has access. Change its role in the people list.",
          );
        }
        const result = await tx.execute(
          sql`select count(*)::int as value from article_shares where article_id = ${id} and (state = 'active' or (state = 'pending' and expires_at > ${now}))`,
        );
        const [limit] = (result as unknown as { rows: { value: number }[] }).rows;
        if (limit?.value >= 10)
          throw new AppError(
            429,
            "RECIPIENT_LIMIT",
            "You can share an article with up to 10 people.",
          );
        // Do not guess which historical case-duplicate account owns a mailbox.
        const recipients = await tx
          .select({ id: user.id, verified: user.emailVerified })
          .from(user)
          .where(sql`lower(btrim(${user.email})) = ${values.email}`);
        if (recipients.length > 1)
          throw new AppError(
            409,
            "AMBIGUOUS_EMAIL",
            "This invitation cannot be assigned safely. Contact support.",
          );
        const recipient = recipients[0];
        const data = {
          email: values.email,
          role: values.role,
          state: recipient?.verified ? ("active" as const) : ("pending" as const),
          recipientId: recipient?.verified ? recipient.id : null,
          activatedAt: recipient?.verified ? now : null,
          expiresAt: new Date(now.getTime() + 7 * 86_400_000),
          generation: existing ? existing.generation + 1 : 1,
          updatedAt: now,
        };
        const [share] = existing
          ? await tx
              .update(articleShares)
              .set(data)
              .where(eq(articleShares.id, existing.id))
              .returning()
          : await tx
              .insert(articleShares)
              .values({ ...data, articleId: id, inviterId: actorId })
              .returning();
        const deliveryId = await message(tx, policy, share);
        await notify(tx, share, "access_granted", policy.sharingRevision + 1);
        await advance(tx, id);
        return { deliveryId, shareId: share.id };
      });
    },
    async changeRole(inputId: unknown, inputShareId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const shareId = articleIdSchema.parse(inputShareId);
      const values = roleSchema.parse(input);
      return db.transaction(async (tx) => {
        const policy = await owner(tx, id, values.revision);
        const [share] = await tx
          .select()
          .from(articleShares)
          .where(and(eq(articleShares.id, shareId), eq(articleShares.articleId, id)));
        if (!share || share.state === "revoked" || expired(share, new Date()))
          throw new AppError(
            404,
            "SHARE_UNAVAILABLE",
            "This access is no longer active. Send a new invitation.",
          );
        if (share.role === values.role) return { deliveryId: null };
        const [updated] = await tx
          .update(articleShares)
          .set({ role: values.role, generation: share.generation + 1, updatedAt: new Date() })
          .where(eq(articleShares.id, shareId))
          .returning();
        const deliveryId = null;
        await notify(tx, updated, "role_changed", policy.sharingRevision + 1);
        await advance(tx, id);
        return { deliveryId };
      });
    },
    async revoke(inputId: unknown, inputShareId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const shareId = articleIdSchema.parse(inputShareId);
      const values = sharingRevisionSchema.parse(input);
      await db.transaction(async (tx) => {
        await owner(tx, id, values.revision);
        const [share] = await tx
          .update(articleShares)
          .set({
            state: "revoked",
            generation: sql`${articleShares.generation} + 1`,
            updatedAt: new Date(),
          })
          .where(and(eq(articleShares.id, shareId), eq(articleShares.articleId, id)))
          .returning();
        if (!share) throw new AppError(404, "SHARE_UNAVAILABLE", "This access is unavailable.");
        await advance(tx, id);
      });
    },
    async resend(inputId: unknown, inputShareId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const shareId = articleIdSchema.parse(inputShareId);
      const values = sharingRevisionSchema.parse(input);
      return db.transaction(async (tx) => {
        const policy = await owner(tx, id, values.revision);
        const [share] = await tx
          .select()
          .from(articleShares)
          .where(and(eq(articleShares.id, shareId), eq(articleShares.articleId, id)));
        if (!share || share.state === "revoked")
          throw new AppError(404, "SHARE_UNAVAILABLE", "Send a new invitation for this address.");
        const [event] = await tx
          .select()
          .from(emailDeliveries)
          .where(eq(emailDeliveries.shareId, shareId))
          .orderBy(sql`${emailDeliveries.createdAt} desc`, sql`${emailDeliveries.id} desc`)
          .limit(1);
        if (
          !expired(share, new Date()) &&
          event &&
          event.generation === share.generation &&
          event.state !== "accepted" &&
          event.attempts < 3 &&
          (!event.firstAttemptAt || Date.now() - event.firstAttemptAt.getTime() < 23 * 3_600_000)
        )
          return { deliveryId: event.id };
        if (Date.now() - share.updatedAt.getTime() < 60_000)
          throw new AppError(
            429,
            "RESEND_COOLDOWN",
            "Wait a minute before resending this invitation.",
          );
        if (expired(share, new Date())) {
          const result = await tx.execute(
            sql`select count(*)::int as value from article_shares where article_id = ${id} and (state = 'active' or (state = 'pending' and expires_at > now()))`,
          );
          if ((result as unknown as { rows: { value: number }[] }).rows[0].value >= 10)
            throw new AppError(
              429,
              "RECIPIENT_LIMIT",
              "You can share an article with up to 10 people.",
            );
        }
        const [updated] = await tx
          .update(articleShares)
          .set({
            generation: share.generation + 1,
            expiresAt: new Date(Date.now() + 7 * 86_400_000),
            updatedAt: new Date(),
          })
          .where(eq(articleShares.id, shareId))
          .returning();
        const deliveryId = await message(tx, policy, updated);
        await advance(tx, id);
        return { deliveryId };
      });
    },
    async claim() {
      // The caller uses POST with a verified DB session; this independently rechecks identity.
      const [account] = await db.select().from(user).where(eq(user.id, actorId));
      if (!account?.emailVerified)
        throw new AppError(
          403,
          "VERIFY_EMAIL",
          "Verify your account email before receiving shared articles.",
        );
      const candidates = await db
        .select({ articleId: articleShares.articleId })
        .from(articleShares)
        .where(
          and(
            eq(articleShares.email, account.email.trim().toLowerCase()),
            eq(articleShares.state, "pending"),
            gt(articleShares.expiresAt, new Date()),
          ),
        )
        .orderBy(asc(articleShares.articleId))
        .limit(100);
      let claimed = 0;
      await db.transaction(async (tx) => {
        for (const candidate of candidates) {
          const [policy] = await tx
            .select()
            .from(articles)
            .where(eq(articles.id, candidate.articleId))
            .for("update");
          if (!policy) continue;
          const [identity] = await tx.select().from(user).where(eq(user.id, actorId));
          if (!identity?.emailVerified)
            throw new AppError(403, "VERIFY_EMAIL", "Verify your account email first.");
          const duplicates = await tx
            .select({ id: user.id })
            .from(user)
            .where(sql`lower(btrim(${user.email})) = ${identity.email.trim().toLowerCase()}`);
          if (duplicates.length !== 1) continue;
          const [share] = await tx
            .update(articleShares)
            .set({
              state: "active",
              recipientId: actorId,
              activatedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(articleShares.articleId, policy.id),
                eq(articleShares.email, identity.email.trim().toLowerCase()),
                eq(articleShares.state, "pending"),
                gt(articleShares.expiresAt, new Date()),
              ),
            )
            .returning();
          if (!share) continue;
          await advance(tx, policy.id);
          await notify(tx, share, "access_granted", policy.sharingRevision + 1);
          claimed++;
        }
      });
      return { claimed };
    },
    async invitation(input: unknown): Promise<InvitationStatus> {
      const id = articleIdSchema.parse(input);
      const [share] = await db.select().from(articleShares).where(eq(articleShares.id, id));
      if (!share || share.state === "revoked" || expired(share, new Date()))
        return { state: "unavailable" };
      const [account] = await db.select().from(user).where(eq(user.id, actorId));
      if (!account?.emailVerified || account.email.trim().toLowerCase() !== share.email)
        return { state: "wrong_account" };
      if (share.state !== "active" || share.recipientId !== actorId)
        return { state: "unavailable" };
      return { state: "available", articleId: share.articleId };
    },
    async pending() {
      const [account] = await db.select().from(user).where(eq(user.id, actorId));
      if (!account?.emailVerified)
        throw new AppError(403, "VERIFY_EMAIL", "Verify your account email first.");
      const rows = await db
        .select({ id: articleShares.id, expiresAt: articleShares.expiresAt })
        .from(articleShares)
        .where(
          and(
            eq(articleShares.email, account.email.trim().toLowerCase()),
            eq(articleShares.state, "pending"),
            gt(articleShares.expiresAt, new Date()),
          ),
        )
        .limit(100);
      return rows;
    },
  };
}
