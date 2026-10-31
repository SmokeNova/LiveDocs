import { createHash } from "node:crypto";
import { and, asc, eq, gt, inArray, sql } from "drizzle-orm";
import { APIError } from "better-auth";
import { articles, articleShares, notifications } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import type {
  ArticleDatabase,
  ArticleTransaction,
} from "@/modules/articles/data/article-repository";
import { articleIdSchema } from "@/modules/articles/schemas";
import { resolveArticleAccess, requireCapability } from "@/modules/sharing/data/article-access";
import { invitationEmail } from "@/modules/sharing/data/invitation-email";
import { MAX_RECIPIENTS } from "@/modules/sharing/constants";
import {
  inviteSchema,
  policySchema,
  roleSchema,
  sharingRevisionSchema,
} from "@/modules/sharing/schemas";
import { reserveAuthEmailRequest } from "@/modules/auth/data/auth-email-budget";
import type { AuthEmailTemplate } from "@/modules/auth/data/auth-email-template";
import type { RoomAccessControl } from "@/modules/collaboration/data/room-access";
import { AppError } from "@/server/errors";
import { shownPhoto } from "@/modules/account/data/shown-photo";
import type { InvitationContext, SharingState } from "@/modules/sharing/types";

/** `origin` throws when mail is not configured, so invitations fail before committing access. */
export type InvitationMail = {
  origin: () => string;
  send: (to: string, template: AuthEmailTemplate, idempotencyKey: string) => Promise<boolean>;
};
type Share = typeof articleShares.$inferSelect;
type Policy = typeof articles.$inferSelect;
type Outgoing = { shareId: string; generation: number; to: string; template: AuthEmailTemplate };

const INVITATION_TTL = 7 * 86_400_000;
const RESEND_COOLDOWN = 60_000;
const recipientLimit = () =>
  new AppError(
    429,
    "RECIPIENT_LIMIT",
    `Up to ${MAX_RECIPIENTS + 1} people can work on an article, including you. Remove someone to invite another.`,
  );
const expired = (s: Share, now: Date) => s.state === "pending" && s.expiresAt <= now;

async function advance(tx: ArticleTransaction, id: string) {
  await tx
    .update(articles)
    .set({ sharingRevision: sql`${articles.sharingRevision} + 1` })
    .where(eq(articles.id, id));
}

async function notify(
  tx: ArticleTransaction,
  share: Share,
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

/** Emails are stored lowercase by Better Auth and the auth hooks, so equality uses the index. */
async function verifiedAccount(tx: ArticleTransaction, email: string) {
  const [account] = await tx
    .select({ id: user.id, verified: user.emailVerified })
    .from(user)
    .where(eq(user.email, email));
  return account?.verified ? account : null;
}

async function activeRecipients(tx: ArticleTransaction, id: string, now: Date) {
  const result = await tx.execute(
    sql`select count(*)::int as value from article_shares where article_id = ${id} and (state = 'active' or (state = 'pending' and expires_at > ${now}))`,
  );
  return (result as unknown as { rows: { value: number }[] }).rows[0]?.value ?? 0;
}

/**
 * Activates every unexpired pending invitation for a newly verified account. Runs inside Better
 * Auth's after-verification hook, so access exists before the first workspace request.
 */
export async function claimInvitations(db: ArticleDatabase, userId: string) {
  return db.transaction(async (tx) => {
    const [account] = await tx
      .select({ email: user.email, verified: user.emailVerified })
      .from(user)
      .where(eq(user.id, userId));
    if (!account?.verified) return 0;
    const now = new Date();
    const pending = await tx
      .select({ articleId: articleShares.articleId })
      .from(articleShares)
      .where(
        and(
          eq(articleShares.email, account.email),
          eq(articleShares.state, "pending"),
          gt(articleShares.expiresAt, now),
        ),
      )
      .orderBy(asc(articleShares.articleId))
      .limit(100);
    if (!pending.length) return 0;
    // Deterministic lock order prevents deadlocks with concurrent owner mutations.
    const policies = await tx
      .select({ id: articles.id, sharingRevision: articles.sharingRevision })
      .from(articles)
      .where(
        inArray(
          articles.id,
          pending.map((p) => p.articleId),
        ),
      )
      .orderBy(asc(articles.id))
      .for("update");
    let claimed = 0;
    for (const policy of policies) {
      const [share] = await tx
        .update(articleShares)
        .set({ state: "active", recipientId: userId, activatedAt: now, updatedAt: now })
        .where(
          and(
            eq(articleShares.articleId, policy.id),
            eq(articleShares.email, account.email),
            eq(articleShares.state, "pending"),
            gt(articleShares.expiresAt, now),
          ),
        )
        .returning();
      if (!share) continue;
      await advance(tx, policy.id);
      await notify(tx, share, "access_granted", policy.sharingRevision + 1);
      claimed++;
    }
    return claimed;
  });
}

/** Signup/login context for an invitation link. Revoked or expired invitations reveal nothing. */
export async function invitationContext(
  db: ArticleDatabase,
  input: unknown,
): Promise<InvitationContext | null> {
  const parsed = articleIdSchema.safeParse(input);
  if (!parsed.success) return null;
  const [row] = await db
    .select({ share: articleShares, title: articles.title, inviterName: user.name })
    .from(articleShares)
    .innerJoin(articles, eq(articles.id, articleShares.articleId))
    .innerJoin(user, eq(user.id, articleShares.inviterId))
    .where(eq(articleShares.id, parsed.data));
  if (!row || row.share.state === "revoked" || expired(row.share, new Date())) return null;
  const [account] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, row.share.email));
  return {
    shareId: row.share.id,
    email: row.share.email,
    articleId: row.share.articleId,
    title: row.title,
    inviterName: row.inviterName,
    role: row.share.role,
    accountExists: !!account,
  };
}

export function sharingService(
  db: ArticleDatabase,
  actorId: string,
  mail: InvitationMail,
  rooms: RoomAccessControl,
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
  /** Reserves shared provider budgets in the transaction, so a rejected email rolls back access. */
  async function prepareEmail(
    tx: ArticleTransaction,
    policy: Policy,
    share: Share,
  ): Promise<Outgoing> {
    const origin = mail.origin();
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
    return {
      shareId: share.id,
      generation: share.generation,
      to: share.email,
      template: invitationEmail({
        origin,
        inviterName: inviter.name,
        title: policy.title,
        role: share.role,
        shareId: share.id,
        articleId: policy.id,
        expiresAt: share.expiresAt,
        pending: share.state === "pending",
      }),
    };
  }
  /** Sends after commit: a provider outage never rolls back access that was already saved. */
  async function deliver(outgoing: Outgoing | null) {
    if (!outgoing) return;
    let sent = false;
    try {
      sent = await mail.send(
        outgoing.to,
        outgoing.template,
        `livedocs-invitation-${outgoing.shareId}-${outgoing.generation}`,
      );
    } catch {
      console.error("Invitation email failed. The owner can resend it from the share dialog.");
    }
    await db
      .update(articleShares)
      .set({ emailStatus: sent ? "sent" : "failed", emailedAt: new Date() })
      .where(
        and(
          eq(articleShares.id, outgoing.shareId),
          eq(articleShares.generation, outgoing.generation),
        ),
      );
  }
  /**
   * Narrows the live room before the transaction commits. Liveblocks keeps open connections as
   * they are, so the room is reconnected and Liveblocks re-checks everyone against the narrower
   * permissions. If that fails, the change rolls back rather than leaving write access live.
   */
  async function restrictRoom(policy: Policy, share: Share, access: "read" | null) {
    if (policy.documentMode !== "collaborative" || share.state !== "active" || !share.recipientId)
      return;
    await rooms.restrict(policy.id, share.recipientId, access);
  }
  /** After commit: open editors re-check their access now instead of at their next poll. */
  async function announce(policy: Policy) {
    if (policy.documentMode === "collaborative")
      await rooms.announce(policy.id, { type: "access" });
  }
  async function updateRole(
    tx: ArticleTransaction,
    policy: Policy,
    share: Share,
    role: Share["role"],
  ) {
    if (share.role === role) return;
    if (role === "Viewer") await restrictRoom(policy, share, "read");
    const [updated] = await tx
      .update(articleShares)
      .set({ role, generation: share.generation + 1, updatedAt: new Date() })
      .where(eq(articleShares.id, share.id))
      .returning();
    await notify(tx, updated, "role_changed", policy.sharingRevision + 1);
    await advance(tx, policy.id);
  }
  return {
    async state(inputId: unknown): Promise<SharingState> {
      const id = articleIdSchema.parse(inputId);
      return db.transaction(
        async (tx) => {
          const { policy, access } = await resolveArticleAccess(tx, id, actorId);
          requireCapability(access, "canManageSharing");
          const [person] = await tx
            .select({ name: user.name, email: user.email, image: user.image })
            .from(user)
            .where(eq(user.id, policy.ownerId));
          const rows = await tx
            .select({ share: articleShares, name: user.name, image: user.image })
            .from(articleShares)
            .leftJoin(user, eq(user.id, articleShares.recipientId))
            .where(and(eq(articleShares.articleId, id), sql`${articleShares.state} <> 'revoked'`))
            .orderBy(
              sql`case when ${articleShares.state} = 'active' then 0 when ${articleShares.expiresAt} > now() then 1 else 2 end`,
              asc(articleShares.createdAt),
            )
            .limit(100);
          const now = new Date();
          return {
            revision: policy.sharingRevision,
            publicViewEnabled: policy.publicViewEnabled,
            allowViewerDownloads: policy.allowViewerDownloads,
            ownerName: person.name,
            ownerEmail: person.email,
            ownerImage: shownPhoto(person.image, policy.ownerId),
            shares: rows.map(({ share, name, image }) => ({
              id: share.id,
              email: share.email,
              name,
              image: share.recipientId ? shownPhoto(image, share.recipientId) : null,
              role: share.role,
              state: expired(share, now) ? "expired" : (share.state as "pending" | "active"),
              emailStatus: share.emailStatus,
              emailedAt: share.emailedAt?.toISOString() ?? null,
              expiresAt: share.expiresAt.toISOString(),
            })),
          };
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
      );
    },
    async policy(inputId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const values = policySchema.parse(input);
      const policy = await db.transaction(async (tx) => {
        const current = await owner(tx, id, values.revision);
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
        return current;
      });
      await announce(policy);
    },
    async invite(inputId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const values = inviteSchema.parse(input);
      const { shareId, message, policy } = await db.transaction(async (tx) => {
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
          // Inviting someone who already has access simply updates their role.
          await updateRole(tx, policy, existing, values.role);
          return { shareId: existing.id, message: null, policy };
        }
        if ((await activeRecipients(tx, id, now)) >= MAX_RECIPIENTS) throw recipientLimit();
        const recipient = await verifiedAccount(tx, values.email);
        const data = {
          email: values.email,
          role: values.role,
          state: recipient ? ("active" as const) : ("pending" as const),
          recipientId: recipient?.id ?? null,
          activatedAt: recipient ? now : null,
          expiresAt: new Date(now.getTime() + INVITATION_TTL),
          generation: existing ? existing.generation + 1 : 1,
          emailStatus: null,
          emailedAt: null,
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
        const message = await prepareEmail(tx, policy, share);
        await notify(tx, share, "access_granted", policy.sharingRevision + 1);
        await advance(tx, id);
        // A room exists only once someone has opened the article; until then there's nothing to copy.
        if (share.recipientId && policy.documentMode === "collaborative")
          await rooms.grant(id, share.recipientId, share.role === "Viewer" ? "read" : "write");
        return { shareId: share.id, message, policy };
      });
      await announce(policy);
      await deliver(message);
      return { shareId };
    },
    async changeRole(inputId: unknown, inputShareId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const shareId = articleIdSchema.parse(inputShareId);
      const values = roleSchema.parse(input);
      const policy = await db.transaction(async (tx) => {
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
        await updateRole(tx, policy, share, values.role);
        return policy;
      });
      await announce(policy);
    },
    async revoke(inputId: unknown, inputShareId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const shareId = articleIdSchema.parse(inputShareId);
      const values = sharingRevisionSchema.parse(input);
      const policy = await db.transaction(async (tx) => {
        const policy = await owner(tx, id, values.revision);
        const [current] = await tx
          .select()
          .from(articleShares)
          .where(and(eq(articleShares.id, shareId), eq(articleShares.articleId, id)));
        if (current) await restrictRoom(policy, current, null);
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
        return policy;
      });
      await announce(policy);
    },
    /** Sends the invitation again; an expired invitation is renewed for another seven days. */
    async resend(inputId: unknown, inputShareId: unknown, input: unknown) {
      const id = articleIdSchema.parse(inputId);
      const shareId = articleIdSchema.parse(inputShareId);
      const values = sharingRevisionSchema.parse(input);
      const outgoing = await db.transaction(async (tx) => {
        const policy = await owner(tx, id, values.revision);
        const [share] = await tx
          .select()
          .from(articleShares)
          .where(and(eq(articleShares.id, shareId), eq(articleShares.articleId, id)));
        if (!share || share.state === "revoked")
          throw new AppError(404, "SHARE_UNAVAILABLE", "Send a new invitation for this address.");
        const now = new Date();
        if (share.emailedAt && now.getTime() - share.emailedAt.getTime() < RESEND_COOLDOWN)
          throw new AppError(
            429,
            "RESEND_COOLDOWN",
            "Wait a minute before resending this invitation.",
          );
        if (expired(share, now) && (await activeRecipients(tx, id, now)) >= MAX_RECIPIENTS)
          throw recipientLimit();
        // The recipient may have verified an account since the first invitation.
        const recipient = share.state === "pending" ? await verifiedAccount(tx, share.email) : null;
        const [updated] = await tx
          .update(articleShares)
          .set({
            generation: share.generation + 1,
            updatedAt: now,
            ...(share.state === "pending"
              ? { expiresAt: new Date(now.getTime() + INVITATION_TTL) }
              : {}),
            ...(recipient ? { state: "active", recipientId: recipient.id, activatedAt: now } : {}),
          })
          .where(eq(articleShares.id, shareId))
          .returning();
        const message = await prepareEmail(tx, policy, updated);
        if (recipient) await notify(tx, updated, "access_granted", policy.sharingRevision + 1);
        await advance(tx, id);
        return message;
      });
      await deliver(outgoing);
    },
  };
}
