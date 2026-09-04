import type { LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Optional primary action. No illustration, no gradient — ever. */
  action?: React.ReactNode;
  size?: "sm" | "md";
  className?: string;
};

/**
 * Centred in the available area: a muted icon, a title, one line of guidance,
 * and at most one action.
 */
function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  size = "md",
  className,
}: EmptyStateProps) {
  const compact = size === "sm";

  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "px-4 py-12" : "px-6 py-20",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("text-smoke", compact ? "size-7" : "size-8")}
        strokeWidth={1.5}
      />
      <p
        className={cn("text-mist font-medium", compact ? "text-caption mt-3" : "text-body-sm mt-4")}
      >
        {title}
      </p>
      <p
        className={cn(
          "text-fog mt-1.5 text-balance",
          compact ? "text-meta max-w-[220px]" : "text-caption max-w-[320px]",
        )}
      >
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export { EmptyState };
