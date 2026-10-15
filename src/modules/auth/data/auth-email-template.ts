import { EMAIL_OTP_EXPIRES_IN, PASSWORD_RESET_EXPIRES_IN } from "@/modules/auth/constants";

export type AuthEmailTemplate = { subject: string; html: string; text: string };

// Email clients require inline styles: these mirror the established globals.css tokens.
export const colors = {
  void: "#070809",
  carbon: "#0d0e10",
  graphite: "#2b2e31",
  fog: "#a7aba5",
  paper: "#fafbf7",
  signal: "#f2d94e",
} as const;

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function emailShell(
  heading: string,
  lead: string,
  content: string,
  origin: string,
  footer = "An automated account-security email from LiveDocs.",
) {
  const logo = escapeHtml(new URL("/brand/livedocs-logo.png", origin).href);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;background:${colors.void};color:${colors.paper};font-family:Inter,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;"><tr><td align="center" style="padding:0 0 24px;"><img src="${logo}" width="48" height="48" alt="LiveDocs"><p style="margin:12px 0 0;font-size:20px;color:${colors.paper};">LiveDocs</p></td></tr>
<tr><td style="padding:32px 24px;background:${colors.carbon};border:1px solid ${colors.graphite};border-radius:12px;">
<h1 style="margin:0 0 14px;text-align:center;font-size:28px;font-weight:510;line-height:1.2;">${escapeHtml(heading)}</h1>
<p style="margin:0 0 24px;text-align:center;font-size:16px;line-height:1.6;color:${colors.fog};">${escapeHtml(lead)}</p>${content}</td></tr>
<tr><td style="padding:24px 0;text-align:center;color:${colors.fog};font-size:12px;line-height:1.6;">${escapeHtml(footer)}</td></tr></table></td></tr></table></body></html>`;
}

export function verificationOtpEmail(otp: string, origin: string): AuthEmailTemplate {
  const minutes = EMAIL_OTP_EXPIRES_IN / 60;
  return {
    subject: "Verify your LiveDocs email",
    html: emailShell(
      "Verify your email",
      "Enter this code in LiveDocs to finish setting up your account.",
      `<p style="margin:0 0 24px;text-align:center;font-family:Consolas,monospace;font-size:36px;letter-spacing:8px;color:${colors.signal};">${escapeHtml(otp)}</p>
<p style="margin:0;text-align:center;color:${colors.fog};font-size:14px;line-height:1.6;">Expires in ${minutes} minutes. Only the newest code works. If you did not request this, ignore this email.</p>`,
      origin,
    ),
    text: `Verify your LiveDocs email\n\nYour code: ${otp}\n\nExpires in ${minutes} minutes. Only the newest code works. If you did not request this, ignore this email.`,
  };
}

export function passwordResetEmail(url: string, origin: string): AuthEmailTemplate {
  const minutes = PASSWORD_RESET_EXPIRES_IN / 60;
  const safeUrl = escapeHtml(url);
  return {
    subject: "Reset your LiveDocs password",
    html: emailShell(
      "Reset your password",
      "Choose a new password for your LiveDocs account.",
      `<p style="margin:0 0 24px;text-align:center;"><a href="${safeUrl}" style="display:inline-block;background:${colors.signal};color:${colors.void};padding:14px 22px;border-radius:8px;font-size:16px;text-decoration:none;">Choose a new password</a></p>
<p style="margin:0 0 20px;color:${colors.fog};font-size:14px;line-height:1.6;">This link expires in ${minutes} minutes and works once. If you did not request a reset, ignore this email. Your password has not changed.</p>
<p style="margin:0;color:${colors.fog};font-size:12px;line-height:1.6;overflow-wrap:anywhere;">If the button does not work, open:<br><a href="${safeUrl}" style="color:${colors.signal};">${safeUrl}</a></p>`,
      origin,
    ),
    text: `Reset your LiveDocs password\n\n${url}\n\nThis link expires in ${minutes} minutes and works once. If you did not request a reset, ignore this email. Your password has not changed.`,
  };
}
