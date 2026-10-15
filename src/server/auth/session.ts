import "server-only";

import { cache } from "react";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { getAuth } from "@/server/auth/auth";

export const getSession = cache(async () => {
  const requestHeaders = await headers();
  if (!getSessionCookie(requestHeaders, { cookiePrefix: "livedocs" })) return null;
  // No cookie cache: revocation is checked against Postgres on each request.
  return getAuth().api.getSession({ headers: requestHeaders });
});

export async function requireSession(destination = "/articles") {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(safeReturnPath(destination))}`);
  if (!session.user.emailVerified)
    redirect(`/verify-email?next=${encodeURIComponent(safeReturnPath(destination))}`);
  return session;
}

/** Old unverified sessions cannot bypass the new account-verification policy. */
export const getVerifiedSession = cache(async () => {
  const session = await getSession();
  return session?.user.emailVerified ? session : null;
});
