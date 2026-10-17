import { z } from "zod";
import type { PresenceColorIndex } from "@/modules/collaboration/types";

/** Stable per user, so carets, avatars and the account menu always agree. */
export function presenceColorIndex(userId: string): PresenceColorIndex {
  const hash = [...userId].reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    0,
  );
  return ((hash % 8) + 1) as PresenceColorIndex;
}

/** A token reference, never a raw colour; it is applied as a custom property value. */
export const presenceColor = (index: PresenceColorIndex) => `var(--color-collab-${index})`;

const ROOM_PREFIX = "article:";
export const roomIdFor = (articleId: string) => `${ROOM_PREFIX}${articleId}`;

/** Rooms map one-to-one onto article UUIDs; anything else is rejected before authorization. */
export function articleIdFromRoom(room: unknown) {
  return z
    .string()
    .startsWith(ROOM_PREFIX)
    .transform((value) => value.slice(ROOM_PREFIX.length))
    .pipe(z.uuid())
    .parse(room);
}
