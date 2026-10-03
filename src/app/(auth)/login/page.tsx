import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthForm } from "@/modules/auth/components/auth-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Log in" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const destination = safeReturnPath((await searchParams).next);
  if (await getSession()) redirect(destination);
  return <AuthForm mode="login" destination={destination} />;
}
