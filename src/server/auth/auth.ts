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
  ));
}
