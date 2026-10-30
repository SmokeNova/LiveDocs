"use client";

import { AvatarGroup } from "@/common-components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { cn } from "@/lib/utils";

import type { PresenceSurface } from "../constants";
import type { AvatarPerson } from "../types";
import { PresenceAvatar } from "./presence-avatar";

type AvatarStackProps = {
  people: AvatarPerson[];
  /** The signed-in user, shown first and without a presence ring. */
  self?: AvatarPerson;
  max?: number;
  surface?: PresenceSurface;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

/**
 * Overlapping avatars for everyone currently in the room. Order is self first,
 * then join order; existing avatars are never reordered when someone joins.
 *
 * The row is laid out reversed so earlier entries paint on top without any
 * per-item z-index — the leading avatar stays fully legible.
 */
function AvatarStack({
  people,
  self,
  max = 4,
  surface = "carbon",
  size = "md",
  className,
}: AvatarStackProps) {
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;

  return (
    <AvatarGroup
      className={cn("flex-row-reverse justify-end -space-x-2 space-x-reverse", className)}
    >
      {overflow > 0 ? (
        <span
          className={cn(
            "bg-graphite text-fog text-meta ring-carbon grid size-7 shrink-0 place-items-center",
            "rounded-full font-medium ring-2",
          )}
        >
          +{overflow}
        </span>
      ) : null}

      {[...visible].reverse().map((person) => (
        <Tooltip key={person.id}>
          <TooltipTrigger render={<span className="inline-flex rounded-full" />}>
            <PresenceAvatar person={person} live surface={surface} size={size} />
            <span className="sr-only">{person.name}</span>
          </TooltipTrigger>
          <TooltipContent>{person.name}</TooltipContent>
        </Tooltip>
      ))}

      {self ? (
        <Tooltip>
          <TooltipTrigger render={<span className="inline-flex rounded-full" />}>
            <PresenceAvatar person={self} surface={surface} size={size} />
            <span className="sr-only">{self.name} (you)</span>
          </TooltipTrigger>
          <TooltipContent>You</TooltipContent>
        </Tooltip>
      ) : null}
    </AvatarGroup>
  );
}

export { AvatarStack };
