import { cn } from "@/lib/utils";

import { PRESENCE_COLOR_CLASS } from "../constants";
import type { PresenceColorIndex } from "../types";

type RemoteCaretProps = {
  name: string;
  colorIndex: PresenceColorIndex;
  className?: string;
};

/**
 * A collaborator's caret inside the prose, with the name flag that makes the
 * colour legible. The caret does not blink and its movement is never eased —
 * both read as lag.
 */
function RemoteCaret({ name, colorIndex, className }: RemoteCaretProps) {
  return (
    <span
      className={cn(
        "relative mx-px inline-block h-[1.15em] w-0.5 align-text-bottom",
        "bg-(--presence)",
        PRESENCE_COLOR_CLASS[colorIndex],
        className,
      )}
    >
      <span
        className={cn(
          "text-void absolute -top-[21px] -left-px rounded-sm rounded-bl-none",
          "bg-(--presence) px-1.5 py-[3px] text-[11px] leading-none font-medium whitespace-nowrap",
        )}
      >
        {name}
      </span>
    </span>
  );
}

export { RemoteCaret };
