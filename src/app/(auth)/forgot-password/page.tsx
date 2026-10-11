import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/modules/auth/components/forgot-password-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: PageProps<"/forgot-password">) {
  return <ForgotPasswordForm destination={safeReturnPath((await searchParams).next)} />;
}
