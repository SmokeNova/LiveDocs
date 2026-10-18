import "server-only";
import { collaboration } from "@/modules/collaboration/data/collaboration-server";
import { mediaHttp } from "@/modules/media/data/media-http";
import { media } from "@/modules/media/data/media-server";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { getVerifiedSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";

export const handleImageUploadRequest = mediaHttp({
  origin: () => getEnv().BETTER_AUTH_URL,
  session: getVerifiedSession,
  // A full article re-reads the live document once, so an image removed seconds ago frees its slot.
  service: () => media({ refresh: (id) => collaboration().refresh(id) }),
  limit: (actor) => reserveSharingRequest(getDb(), actor, "image-upload"),
});
