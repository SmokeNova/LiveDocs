import { Avatar, AvatarFallback, AvatarImage } from "@/common-components/ui/avatar";
import { cn } from "@/lib/utils";
import { toInitials } from "@/lib/format";

import { PRESENCE_COLOR_CLASS, PRESENCE_SURFACE_CLASS, type PresenceSurface } from "../constants";
import type { AvatarPerson } from "../types";

type PresenceAvatarProps = {
  person: AvatarPerson;
  /** Draws the 2px presence ring. Only true while the user is live in the room. */
  live?: boolean;
  /** The surface the avatar sits on — fills the gap ring so stacks separate. */
  surface?: PresenceSurface;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

const SIZE_CLASS = {
  xs: "size-5 [&_[data-slot=avatar-fallback]]:text-[8px]",
  sm: "size-6 [&_[data-slot=avatar-fallback]]:text-[9px]",
  md: "size-7 [&_[data-slot=avatar-fallback]]:text-[10px]",
  lg: "size-8 [&_[data-slot=avatar-fallback]]:text-[11px]",
} as const;

/**
 * An avatar that can carry a collaborator's presence ring. Colour alone never
 * identifies anyone — every call site pairs this with a name or a tooltip.
 */
function PresenceAvatar({
  person,
  live = false,
  surface = "carbon",
  size = "md",
  className,
}: PresenceAvatarProps) {
  return (
    <Avatar
      className={cn(
        SIZE_CLASS[size],
        PRESENCE_COLOR_CLASS[person.colorIndex],
        PRESENCE_SURFACE_CLASS[surface],
        live && "shadow-[0_0_0_2px_var(--presence-gap),0_0_0_4px_var(--presence)]",
        className,
      )}
    >
      {person.image ? <AvatarImage src={person.image} alt="" /> : null}
      <AvatarFallback>{toInitials(person.name)}</AvatarFallback>
    </Avatar>
  );
}

export { PresenceAvatar };
