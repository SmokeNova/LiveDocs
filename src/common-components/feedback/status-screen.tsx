import type { LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const TONE_CLASS = {
  neutral: "from-white/8 to-white/2 text-mist ring-white/10",
  signal: "from-signal/18 to-signal/4 text-signal-bright ring-signal/24",
  warning: "from-warning/18 to-warning/4 text-warning ring-warning/24",
  danger: "from-danger/18 to-danger/4 text-danger ring-danger/24",
} as const;

type StatusScreenProps = {
  icon: LucideIcon;
  tone?: keyof typeof TONE_CLASS;
  title: string;
  description: React.ReactNode;
  /** Announce the description: `alert` for failures the person did not cause, else `status`. */
  announce?: "alert" | "status";
  /** A primary action first, then at most one secondary. */
  actions?: React.ReactNode;
  /** A quiet line under the actions, such as which account is signed in. */
  footnote?: React.ReactNode;
  className?: string;
};

/**
 * A full-area state that replaces a screen: access ended, not found, failed to load. Centred,
 * with a toned icon tile, one heading, the reason and the way out.
 */
function StatusScreen({
  icon: Icon,
  tone = "neutral",
  title,
  description,
  announce,
  actions,
  footnote,
  className,
}: StatusScreenProps) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-16 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-14 place-items-center rounded-2xl bg-linear-to-b ring-1 ring-inset",
          TONE_CLASS[tone],
        )}
      >
        <Icon className="size-6" strokeWidth={1.6} />
      </span>
      <h1 className="text-heading text-paper mt-6 font-medium text-balance">{title}</h1>
      <p role={announce} className="text-body-sm text-fog mt-2.5 max-w-sm text-pretty">
        {description}
      </p>
      {actions ? (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>
      ) : null}
      {footnote ? <p className="text-caption text-ash mt-6 text-pretty">{footnote}</p> : null}
    </div>
  );
}

export { StatusScreen };
