import {
  colors,
  emailShell,
  escapeHtml,
  type AuthEmailTemplate,
} from "@/modules/auth/data/auth-email-template";

const ROLE_ACTION = { Viewer: "view", Editor: "edit" } as const;

/**
 * Existing verified accounts get a direct article link. Everyone else gets the signup page,
 * which knows the invitation and returns to the article once the email is verified.
 */
export function invitationEmail(input: {
  inviterName: string;
  title: string;
  role: "Viewer" | "Editor";
  shareId: string;
  articleId: string;
  origin: string;
  expiresAt: Date;
  pending: boolean;
}): AuthEmailTemplate {
  const url = input.pending
    ? new URL(`/signup?invite=${input.shareId}`, input.origin).href
    : new URL(`/articles/${input.articleId}`, input.origin).href;
  const action = ROLE_ACTION[input.role];
  const lead = `${input.inviterName} invited you to ${action} “${input.title}”.`;
  const expires = input.expiresAt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const instructions = input.pending
    ? `Create your free LiveDocs account with this email address to open it. This invitation expires on ${expires}.`
    : "Open it from your LiveDocs workspace. It also appears under Shared with me.";
  const button = input.pending ? "Accept and sign up" : "Open article";
  const safeUrl = escapeHtml(url);
  return {
    subject: `${input.inviterName} shared “${input.title}” with you`,
    text: `${lead}\n\n${instructions}\n\n${button}: ${url}`,
    html: emailShell(
      "An article was shared with you",
      lead,
      `<p style="margin:0 0 24px;text-align:center;"><a href="${safeUrl}" style="display:inline-block;background:${colors.signal};color:${colors.void};padding:14px 22px;border-radius:8px;font-size:16px;text-decoration:none;">${button}</a></p>
<p style="margin:0;text-align:center;color:${colors.fog};font-size:14px;line-height:1.6;">${escapeHtml(instructions)}</p>`,
      input.origin,
      "You received this because someone shared a LiveDocs article with this address.",
    ),
  };
}
