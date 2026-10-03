import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/modules/auth/components/auth-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Create account" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const destination = safeReturnPath((await searchParams).next);
  if (await getSession()) redirect(destination);
  return <AuthForm mode="signup" destination={destination} />;
}
