import { FileTextIcon } from "lucide-react";
import type { InvitationContext } from "@/modules/sharing/types";

/** Tells an invited visitor why they are on an account page and what happens next. */
export function InvitationNotice({
  invitation,
  mode,
}: {
  invitation: InvitationContext;
  mode: "login" | "signup";
}) {
  const action = invitation.role === "Editor" ? "edit" : "view";
  return (
    <div className="border-graphite bg-carbon flex items-start gap-3.5 rounded-xl border p-4">
      <span
        aria-hidden="true"
        className="bg-signal/12 text-signal grid size-10 shrink-0 place-items-center rounded-lg"
      >
        <FileTextIcon className="size-4.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <p className="text-caption text-fog">
          <span className="text-bone font-medium">{invitation.inviterName}</span> invited you to{" "}
          {action}
        </p>
        <p className="text-ui text-paper mt-0.5 font-medium break-words">{invitation.title}</p>
        <p className="text-caption text-ash mt-2">
          {mode === "signup"
            ? "Create your account with the invited email. The article opens right after you confirm it."
            : "Log in with the invited email and the article opens straight away."}
        </p>
      </div>
    </div>
  );
}
