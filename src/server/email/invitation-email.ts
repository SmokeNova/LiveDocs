import "server-only";
import { Resend } from "resend";
import { getEnv } from "@/server/env";
import { parseAuthEmailEnv } from "@/modules/auth/utils/email-env-schema";
import { AppError } from "@/server/errors";
import type { InvitationMail } from "@/modules/sharing/data/sharing-service";

function configuration() {
  try {
    return parseAuthEmailEnv(process.env);
  } catch {
    throw new AppError(
      503,
      "EMAIL_NOT_CONFIGURED",
      "Invitation emails are not configured. Public sharing and writing are still available.",
    );
  }
}

export const invitationMail: InvitationMail = {
  origin: () => {
    configuration();
    return getEnv().BETTER_AUTH_URL;
  },
  async send(to, template, idempotencyKey) {
    const env = configuration();
    const result = await new Resend(env.RESEND_API_KEY).emails.send(
      {
        from: `LiveDocs <${env.AUTH_EMAIL_FROM}>`,
        to: [to],
        subject: template.subject,
        html: template.html,
        text: template.text,
        tags: [{ name: "auth_type", value: "invitation" }],
      },
      { idempotencyKey },
    );
    return !result.error && !!result.data;
  },
};
