import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/modules/auth/components/auth-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { InvitationNotice } from "@/modules/sharing/components/invitation-notice";
import { invitationContext } from "@/modules/sharing/data/sharing-service";
import { getDb } from "@/server/db/client";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Log in" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const invitation = params.invite ? await invitationContext(getDb(), params.invite) : null;
  const destination = invitation
    ? `/articles/${invitation.articleId}`
    : safeReturnPath(params.next);
  // An older unverified session may still log in as another account here.
  const session = await getSession();
  if (session?.user.emailVerified) redirect(destination);
  return (
    <AuthForm
      mode="login"
      destination={destination}
      initialEmail={invitation?.email}
      alternateQuery={invitation ? `invite=${invitation.shareId}` : undefined}
      notice={invitation ? <InvitationNotice invitation={invitation} mode="login" /> : null}
    />
  );
}
