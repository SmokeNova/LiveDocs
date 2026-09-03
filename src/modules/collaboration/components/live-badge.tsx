import { cn } from "@/lib/utils";

import { PRESENCE_COLOR_CLASS } from "../constants";
import type { PresenceColorIndex } from "../types";

type LiveBadgeProps = {
  colorIndex: PresenceColorIndex;
  className?: string;
};

/**
 * "Someone is in this room right now." The pulsing dot carries the
 * collaborator's colour; the word "Live" carries the meaning, so the badge
 * never depends on colour alone.
 */
function LiveBadge({ colorIndex, className }: LiveBadgeProps) {
  return (
    <span
      className={cn(
        "text-micro text-fog inline-flex h-[17px] shrink-0 items-center gap-1 rounded-full",
        "bg-white/4 px-1.5 font-medium shadow-[inset_0_0_0_1px_var(--color-graphite-strong)]",
        PRESENCE_COLOR_CLASS[colorIndex],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="animate-live-pulse size-[5px] rounded-full bg-(--presence) motion-reduce:animate-none"
      />
      Live
    </span>
  );
}

export { LiveBadge };
