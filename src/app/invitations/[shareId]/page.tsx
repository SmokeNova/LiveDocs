import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { articleIdSchema } from "@/modules/articles/schemas";
import { InvitationPage } from "@/modules/sharing/components/invitation-page";
export const metadata: Metadata = {
  title: "Article invitation",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function Page({ params }: PageProps<"/invitations/[shareId]">) {
  const { shareId } = await params;
  if (!articleIdSchema.safeParse(shareId).success) notFound();
  const session = await getSession();
  if (session && !session.user.emailVerified)
    redirect(`/verify-email?next=${encodeURIComponent(`/invitations/${shareId}`)}`);
  return <InvitationPage shareId={shareId} signedIn={!!session} />;
}
