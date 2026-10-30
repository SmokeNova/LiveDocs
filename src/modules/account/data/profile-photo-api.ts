import "server-only";
import { profilePhotoHttp } from "@/modules/account/data/profile-photo-http";
import { profilePhotoService } from "@/modules/account/data/profile-photo";
import { reserveSharingRequest } from "@/modules/sharing/data/sharing-rate-limit";
import { getVerifiedSession } from "@/server/auth/session";
import { cloudinaryGateway } from "@/server/cloudinary";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";

export const profilePhotos = () => profilePhotoService(getDb(), cloudinaryGateway);

export const handleProfilePhotoRequest = profilePhotoHttp({
  origin: () => getEnv().BETTER_AUTH_URL,
  session: getVerifiedSession,
  service: profilePhotos,
  limit: (actor) => reserveSharingRequest(getDb(), actor, "profile-photo"),
});
