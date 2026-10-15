import "server-only";

import { createHmac } from "node:crypto";
import { APIError } from "better-auth";
import { Resend } from "resend";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";
import { parseAuthEmailEnv } from "@/modules/auth/utils/email-env-schema";
import {
  passwordResetEmail,
  verificationOtpEmail,
  type AuthEmailTemplate,
} from "@/modules/auth/data/auth-email-template";
import type { AuthEmailKind, AuthEmailSender } from "@/modules/auth/types";
import { reserveAuthEmailRequest } from "@/modules/auth/data/auth-email-budget";

function digest(value: string) {
  return createHmac("sha256", getEnv().BETTER_AUTH_SECRET).update(value).digest("hex");
}

function emailConfiguration() {
  try {
    return parseAuthEmailEnv(process.env);
  } catch {
    throw new APIError("SERVICE_UNAVAILABLE", {
      code: "AUTH_EMAIL_NOT_CONFIGURED",
      message: "Account emails are not configured yet. Please try again later.",
    });
  }
}

async function reserveRequest(kind: AuthEmailKind, recipient: string) {
  emailConfiguration();
  const recipientKey = digest(recipient.trim().toLowerCase());
  await reserveAuthEmailRequest(getDb(), kind, recipientKey);
}

async function send(
  kind: AuthEmailKind,
  recipient: string,
  eventValue: string,
  template: AuthEmailTemplate,
) {
  const env = emailConfiguration();
  const result = await new Resend(env.RESEND_API_KEY).emails.send(
    {
      from: `LiveDocs <${env.AUTH_EMAIL_FROM}>`,
      to: [recipient.trim().toLowerCase()],
      subject: template.subject,
      html: template.html,
      text: template.text,
      tags: [{ name: "auth_type", value: kind }],
    },
    {
      idempotencyKey: `livedocs-auth-${digest(`${kind}\0${recipient.toLowerCase()}\0${eventValue}`)}`,
    },
  );
  if (result.error || !result.data) throw new Error("Authentication email delivery failed.");
}

export const authEmailSender: AuthEmailSender = {
  reserveRequest,
  sendVerificationOtp(email, otp) {
    return send(
      "verification_otp",
      email,
      otp,
      verificationOtpEmail(otp, getEnv().BETTER_AUTH_URL),
    );
  },
  sendPasswordReset(email, rawUrl) {
    const url = new URL(rawUrl);
    const origin = getEnv().BETTER_AUTH_URL;
    if (url.origin !== origin || !url.pathname.startsWith("/api/auth/reset-password/"))
      throw new Error("Unexpected authentication email URL.");
    return send("password_reset", email, rawUrl, passwordResetEmail(rawUrl, origin));
  },
};
