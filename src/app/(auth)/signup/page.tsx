import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountDeletedNotice } from "@/modules/auth/components/account-deleted-notice";
import { AuthForm } from "@/modules/auth/components/auth-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { InvitationNotice } from "@/modules/sharing/components/invitation-notice";
import { invitationContext } from "@/modules/sharing/data/sharing-service";
import { getDb } from "@/server/db/client";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Create account" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  const invitation = params.invite ? await invitationContext(getDb(), params.invite) : null;
  const destination = invitation
    ? `/articles/${invitation.articleId}`
    : safeReturnPath(params.next);
  const session = await getSession();
  if (session?.user.emailVerified) redirect(destination);
  // The invited address already has an account: logging in is the shortest path.
  if (invitation?.accountExists) redirect(`/login?invite=${invitation.shareId}`);
  return (
    <AuthForm
      mode="signup"
      destination={destination}
      initialEmail={invitation?.email}
      alternateQuery={invitation ? `invite=${invitation.shareId}` : undefined}
      notice={
        invitation ? (
          <InvitationNotice invitation={invitation} mode="signup" />
        ) : params.deleted === "1" ? (
          <AccountDeletedNotice />
        ) : null
      }
    />
  );
}
