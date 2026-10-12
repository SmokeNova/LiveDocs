import "server-only";
import { getEnv } from "@/server/env";
import { parseAuthEmailEnv } from "@/modules/auth/utils/email-env-schema";
import { AppError } from "@/server/errors";
import type { InvitationSender } from "@/modules/sharing/data/delivery-service";

export function invitationMailConfiguration() {
  try {
    const env = parseAuthEmailEnv(process.env);
    return { origin: getEnv().BETTER_AUTH_URL, from: `LiveDocs <${env.AUTH_EMAIL_FROM}>` };
  } catch {
    throw new AppError(
      503,
      "EMAIL_NOT_CONFIGURED",
      "Invitation emails are not configured. Public sharing and writing are still available.",
    );
  }
}
export const sendInvitation: InvitationSender = async (payload, recipient, key) => {
  const env = parseAuthEmailEnv(process.env);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify({ ...payload, to: [recipient] }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok)
    return { state: response.status >= 500 || response.status === 409 ? "unknown" : "failed" };
  const result = await response.json();
  return typeof result.id === "string"
    ? { state: "accepted", providerId: result.id }
    : { state: "unknown" };
};
