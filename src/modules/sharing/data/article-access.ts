import { and, eq } from "drizzle-orm";
import { articles, articleShares } from "@/server/db/schema";
import { user } from "@/server/db/auth-schema";
import type {
  ArticleDatabase,
  ArticleTransaction,
} from "@/modules/articles/data/article-repository";
import type { ArticleAccess } from "@/modules/sharing/types";
import { AppError } from "@/server/errors";

export const unavailable = () =>
  new AppError(404, "NOT_FOUND", "This article does not exist or is unavailable to your account.");
export function accessCapabilities(
  role: ArticleAccess["role"],
  source: ArticleAccess["source"],
  downloads: boolean,
): ArticleAccess {
  return {
    role,
    source,
    canRead: true,
    canEdit: role !== "Viewer",
    canManageSharing: role === "Owner",
    canDelete: role === "Owner",
    canDownload: role !== "Viewer" || downloads,
  };
}
/** Workspace access never falls back to public visibility; public transport opts in explicitly. */
export async function resolveArticleAccess(
  db: ArticleDatabase | ArticleTransaction,
  id: string,
  actorId: string | null,
  /** `share` lets concurrent readers in but waits for sharing changes, which lock for update. */
  options: { lock?: boolean | "share"; publicOnly?: boolean } = {},
) {
  const query = db.select().from(articles).where(eq(articles.id, id));
  const [policy] = await (options.lock
    ? query.for(options.lock === "share" ? "share" : "update")
    : query);
  if (!policy) throw unavailable();
  let access: ArticleAccess | undefined;
  if (options.publicOnly) {
    if (policy.publicViewEnabled)
      access = accessCapabilities("Viewer", "public", policy.allowViewerDownloads);
  } else if (actorId === policy.ownerId) access = accessCapabilities("Owner", "owner", true);
  else if (actorId) {
    const [grant] = await db
      .select({ role: articleShares.role })
      .from(articleShares)
      .innerJoin(user, and(eq(user.id, articleShares.recipientId), eq(user.emailVerified, true)))
      .where(
        and(
          eq(articleShares.articleId, id),
          eq(articleShares.recipientId, actorId),
          eq(articleShares.state, "active"),
        ),
      );
    if (grant) access = accessCapabilities(grant.role, "grant", policy.allowViewerDownloads);
  }
  if (!access) throw unavailable();
  return { policy, access };
}
export function requireCapability(
  access: ArticleAccess,
  capability: "canEdit" | "canDelete" | "canManageSharing" | "canDownload",
) {
  if (!access[capability])
    throw new AppError(403, "FORBIDDEN", "Your access does not allow this action.");
}
