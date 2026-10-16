import "server-only";
import { collaborationHttp } from "@/modules/collaboration/data/collaboration-http";
import { collaboration } from "@/modules/collaboration/data/collaboration-server";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { getVerifiedSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";

export const handleCollaborationRequest = collaborationHttp({
  origin: () => getEnv().BETTER_AUTH_URL,
  session: getVerifiedSession,
  service: collaboration,
  limit: (actor, route) => reserveSharingRequest(getDb(), actor, route),
});
