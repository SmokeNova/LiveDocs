"use client";
import { AvatarStack } from "@/modules/collaboration/components/avatar-stack";
import { useRoomPeople } from "@/modules/collaboration/components/room-people";
import type { Person } from "@/modules/collaboration/types";

/**
 * Everyone else in the room, once per person even with several tabs open. Kept separate so
 * presence updates (every caret move) re-render only this stack.
 */
export function RoomAvatars({ self }: { self: Person }) {
  const others = useRoomPeople(self.id);
  if (!others.length) return null;
  return (
    <AvatarStack
      people={others.map((person) => ({ ...person, email: "" }))}
      self={self}
      max={3}
      surface="carbon"
      size="sm"
    />
  );
}
