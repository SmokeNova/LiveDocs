import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/modules/auth/components/verify-email-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Verify email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: PageProps<"/verify-email">) {
  const destination = safeReturnPath((await searchParams).next);
  const session = await getSession();
  if (session?.user.emailVerified) redirect(destination);
  return <VerifyEmailForm destination={destination} initialEmail={session?.user.email} />;
}
