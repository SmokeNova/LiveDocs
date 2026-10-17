import "server-only";
import { sharingHttp } from "@/modules/sharing/data/sharing-http";
import { sharingFor } from "@/modules/sharing/data/sharing-server";
import { notificationService } from "@/modules/notifications/data/notification-service";
import { collaboration } from "@/modules/collaboration/data/collaboration-server";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { resolveArticleAccess } from "@/modules/sharing/data/article-access";
import { getVerifiedSession } from "@/server/auth/session";
import { getEnv } from "@/server/env";
import { getDb } from "@/server/db/client";
import { articleIdSchema } from "@/modules/articles/schemas";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
export const handleSharingRequest = sharingHttp({
  limit: (actor, route) => reserveSharingRequest(getDb(), actor, route),
  origin: () => getEnv().BETTER_AUTH_URL,
  session: getVerifiedSession,
  sharing: sharingFor,
  notifications: (actor) => notificationService(getDb(), actor),
  reader: (actor, publicOnly) =>
    // Anonymous downloads serve the snapshot as-is, so they cannot drive Liveblocks reads.
    articleReaderService(
      getDb(),
      actor,
      publicOnly,
      publicOnly ? undefined : (id) => collaboration().refresh(id),
    ),
  access: async (actor, id) =>
    (await resolveArticleAccess(getDb(), articleIdSchema.parse(id), actor)).access,
});
