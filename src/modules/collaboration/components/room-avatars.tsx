"use client";
import { useOthers } from "@liveblocks/react";
import { AvatarStack } from "@/modules/collaboration/components/avatar-stack";
import type { Person } from "@/modules/collaboration/types";

type Present = Pick<Person, "id" | "name" | "colorIndex">;
const same = (a: Present[], b: Present[]) =>
  a.length === b.length &&
  a.every((person, index) => person.id === b[index].id && person.name === b[index].name);

/**
 * Everyone else in the room, once per person even with several tabs open. Kept separate so
 * presence updates (every caret move) re-render only this stack.
 */
export function RoomAvatars({ self }: { self: Person }) {
  const others = useOthers((users) => {
    const seen = new Map<string, Present>();
    for (const user of users)
      if (user.id !== self.id && !seen.has(user.id))
        seen.set(user.id, { id: user.id, name: user.info.name, colorIndex: user.info.colorIndex });
    return [...seen.values()];
  }, same);
  if (!others.length) return null;
  return (
    <AvatarStack
      people={others.map((person) => ({ ...person, email: "" }))}
      self={self}
      max={3}
      surface="void"
      size="sm"
    />
  );
}
