import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/modules/auth/components/auth-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Log in" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const destination = safeReturnPath(params.next);
  const session = await getSession();
  if (session)
    redirect(
      session.user.emailVerified
        ? destination
        : `/verify-email?next=${encodeURIComponent(destination)}`,
    );
  return <AuthForm mode="login" destination={destination} verified={params.verified === "1"} />;
}
