"use client";
import { useOthers } from "@/modules/collaboration/state/room-context";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/common-components/ui/dropdown-menu";
import { PresenceAvatar } from "@/modules/collaboration/components/presence-avatar";
import type { Person } from "@/modules/collaboration/types";

type Present = Pick<Person, "id" | "name" | "colorIndex" | "image">;
const same = (a: Present[], b: Present[]) =>
  a.length === b.length &&
  a.every(
    (person, index) =>
      person.id === b[index].id && person.name === b[index].name && person.image === b[index].image,
  );

/** Everyone else in the room, once per person even with several tabs open. */
export function useRoomPeople(selfId: string): Present[] {
  return useOthers((users) => {
    const seen = new Map<string, Present>();
    for (const user of users)
      if (user.id !== selfId && !seen.has(user.id))
        seen.set(user.id, {
          id: user.id,
          name: user.info.name,
          colorIndex: user.info.colorIndex,
          image: user.info.avatar ?? null,
        });
    return [...seen.values()];
  }, same);
}

/** “You + 2 others”: a count that stays honest when presence is the only signal shown. */
export function RoomHeadcount({ self }: { self: Person }) {
  const others = useRoomPeople(self.id).length;
  return <>{others ? `You + ${others} ${others === 1 ? "other" : "others"}` : "Just you"}</>;
}

/** The phone header's menu lists who is here, since the avatar stack does not fit. */
export function RoomPeopleMenuGroup({ self }: { self: Person }) {
  const others = useRoomPeople(self.id);
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Here now</DropdownMenuLabel>
      {[{ ...self, name: `${self.name} (you)` }, ...others].map((person) => (
        <DropdownMenuItem key={person.id} disabled className="data-disabled:opacity-100">
          <PresenceAvatar
            person={person}
            live={person.id !== self.id}
            surface="obsidian"
            size="xs"
          />
          <span className="min-w-0 truncate">{person.name}</span>
        </DropdownMenuItem>
      ))}
    </DropdownMenuGroup>
  );
}
