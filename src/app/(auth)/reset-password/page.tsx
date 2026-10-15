import type { Metadata } from "next";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";
import { safeReturnPath } from "@/modules/auth/utils/return-path";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const params = await searchParams;
  const token =
    typeof params.token === "string" && params.token.length <= 256 ? params.token : null;
  return (
    <ResetPasswordForm
      token={token}
      invalid={Boolean(params.error)}
      destination={safeReturnPath(params.next)}
    />
  );
}
