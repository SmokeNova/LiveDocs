import "server-only";
import { profilePhotoHttp } from "@/modules/account/data/profile-photo-http";
import { profilePhotoService } from "@/modules/account/data/profile-photo";
import { PHOTO_UPLOADS_PER_DAY } from "@/modules/account/constants";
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
  limit: async (actor, method) => {
    await reserveSharingRequest(getDb(), actor, "profile-photo");
    // Each ticket can store a file, so new uploads also have a daily cap.
    if (method === "POST")
      await reserveSharingRequest(getDb(), actor, "profile-photo-upload", Date.now(), {
        limit: PHOTO_UPLOADS_PER_DAY,
        windowMs: 86_400_000,
        message: "You've uploaded a lot of photos today. Try again tomorrow.",
      });
  },
});
