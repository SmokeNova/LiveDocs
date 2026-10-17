import "server-only";
import { mediaHttp } from "@/modules/media/data/media-http";
import { media } from "@/modules/media/data/media-server";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { getVerifiedSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";

export const handleImageUploadRequest = mediaHttp({
  origin: () => getEnv().BETTER_AUTH_URL,
  session: getVerifiedSession,
  service: media,
  limit: (actor) => reserveSharingRequest(getDb(), actor, "image-upload"),
});
