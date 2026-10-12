import { emailShell, colors } from "@/modules/auth/data/auth-email-template";

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (v) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[v]!,
  );
export function invitationEmail(input: {
  name: string;
  title: string;
  role: string;
  shareId: string;
  origin: string;
  from: string;
  expiresAt: Date;
  pending: boolean;
}) {
  const url = `${input.origin}/invitations/${input.shareId}`;
  const instructions = input.pending
    ? `Create or sign in to a LiveDocs account using this email address. Verify your account email to receive access. This invitation expires ${input.expiresAt.toISOString()}.`
    : "Sign in to your LiveDocs account to open the article.";
  const text = `${input.name} shared “${input.title}” with you as ${input.role}.\n\n${instructions}\n\nOpen invitation: ${url}\n\nEditors can change the title and body. Viewers can read. Shared edits save with revision checks; they do not sync live.`;
  return {
    from: input.from,
    subject: "An article was shared with you on LiveDocs",
    text,
    html: emailShell(
      "An article was shared with you",
      `${input.name} shared “${input.title}” with you as ${input.role}.`,
      `<p style="margin:0 0 24px;color:${colors.fog};font-size:14px;line-height:1.6;">${escape(instructions)}</p><p style="margin:0 0 24px;text-align:center;"><a href="${escape(url)}" style="display:inline-block;background:${colors.signal};color:${colors.void};padding:14px 22px;border-radius:8px;font-size:16px;text-decoration:none;">Open invitation</a></p><p style="margin:0;color:${colors.fog};font-size:14px;line-height:1.6;">Editors can change the title and body. Viewers can read. Shared edits do not sync live.</p>`,
      input.origin,
      "An article-sharing invitation from LiveDocs.",
    ),
  };
}
