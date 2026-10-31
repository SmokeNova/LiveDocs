import "server-only";

import { createAuth } from "@/modules/auth/data/auth-config";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";
import { waitUntil } from "@vercel/functions";
import { authEmailSender } from "@/server/email/auth-email";
import { claimInvitations } from "@/modules/sharing/data/sharing-service";

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return (auth ??= createAuth(
    getDb(),
    getEnv(),
    authEmailSender,
    (promise) => {
      waitUntil(
        promise.catch(() => {
          console.error(
            "Authentication email delivery failed. Check Resend configuration and account limits.",
          );
        }),
      );
    },
    (userId) => claimInvitations(getDb(), userId),
    async (userId) => {
      // Loaded on use: every session check imports this file, and deletion needs the
      // Liveblocks and Cloudinary clients.
      const [
        { accountDeletion },
        { removeArticleResources },
        { collaborationRooms },
        { profilePhotos },
      ] = await Promise.all([
        import("@/modules/account/data/account-deletion"),
        import("@/modules/articles/data/articles-server"),
        import("@/modules/collaboration/data/collaboration-server"),
        import("@/modules/account/data/profile-photo-api"),
      ]);
      await accountDeletion(getDb(), {
        rooms: collaborationRooms,
        removeArticle: removeArticleResources,
      }).deleteData(userId);
      await profilePhotos().removeAll(userId);
    },
  ));
}
