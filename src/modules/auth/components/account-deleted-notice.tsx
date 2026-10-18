import { CheckIcon } from "lucide-react";

/** Confirms a finished account deletion; toasts don't outlive the workspace it happened in. */
export function AccountDeletedNotice() {
  return (
    <div
      role="status"
      className="border-graphite bg-carbon flex items-start gap-3.5 rounded-xl border p-4"
    >
      <span
        aria-hidden="true"
        className="bg-signal/12 text-signal grid size-10 shrink-0 place-items-center rounded-lg"
      >
        <CheckIcon className="size-4.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <p className="text-ui text-paper font-medium">Your account has been deleted</p>
        <p className="text-caption text-ash mt-1">
          Your articles, images and access are gone, and you’ve been signed out everywhere.
        </p>
      </div>
    </div>
  );
}
