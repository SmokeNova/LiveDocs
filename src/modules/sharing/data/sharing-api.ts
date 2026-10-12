import "server-only";
import { sharingHttp } from "@/modules/sharing/data/sharing-http";
import { sharingFor } from "@/modules/sharing/data/sharing-server";
import { notificationService } from "@/modules/notifications/data/notification-service";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { resolveArticleAccess } from "@/modules/sharing/data/article-access";
import { deliverInvitation } from "@/modules/sharing/data/delivery-service";
import { sendInvitation } from "@/server/email/invitation-email";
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
  reader: (actor, publicOnly) => articleReaderService(getDb(), actor, publicOnly),
  access: async (actor, id) =>
    (await resolveArticleAccess(getDb(), articleIdSchema.parse(id), actor)).access,
  deliver: (id) => deliverInvitation(getDb(), id, sendInvitation),
});
