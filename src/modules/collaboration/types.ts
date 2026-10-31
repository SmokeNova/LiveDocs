/** Index into the eight-colour presence palette (`--color-collab-1…8`). */
export type PresenceColorIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type Person = {
  id: string;
  name: string;
  email: string;
  /**
   * Stable per user — `collab[hash(userId) % 8]`, resolved once and shared by
   * carets, the avatar stack and thread author dots so all three agree.
   */
  colorIndex: PresenceColorIndex;
  /** Profile photo URL; initials show without one. */
  image?: string | null;
};

/** What an avatar shows: never an email, so it can describe people the viewer can't manage. */
export type AvatarPerson = Pick<Person, "id" | "name" | "colorIndex" | "image">;

export type PresenceState = "idle" | "viewing" | "editing";

/** What every client in a room can see about a participant. Set only by the auth endpoint. */
export type CollaboratorInfo = {
  name: string;
  /** `var(--color-collab-N)`; the Tiptap caret applies it as a custom property value. */
  color: string;
  colorIndex: PresenceColorIndex;
  /** Profile photo URL; Liveblocks reserves this key as an optional string, so no photo omits it. */
  avatar?: string;
};

/**
 * Sent by our server only (clients trust events with `connectionId === -1`). Titles live in
 * Postgres, so a rename is announced rather than synced as CRDT; `access` asks every client to
 * re-check its grant at once.
 */
export type RoomEvent = { type: "title"; title: string } | { type: "access" };

export type RoomAccess = "write" | "read";

/** The only Liveblocks operations the server needs; tests substitute an in-memory fake. */
export type RoomGateway = {
  ensureRoom(roomId: string): Promise<void>;
  readDocument(roomId: string): Promise<Uint8Array>;
  writeDocument(roomId: string, update: Uint8Array): Promise<void>;
  /** Mirrors one member's grant into the room's permissions; `null` removes them. */
  setAccess(roomId: string, userId: string, access: RoomAccess | null): Promise<void>;
  /** An ID token: who the user is. What they may do comes from the room's permissions. */
  identify(userId: string, info: CollaboratorInfo): Promise<{ status: number; body: string }>;
  /** Drops every open connection, so each one re-checks the room's permissions to reconnect. */
  disconnectAll(roomId: string): Promise<void>;
  broadcast(roomId: string, event: RoomEvent): Promise<void>;
  deleteRoom(roomId: string): Promise<void>;
};

declare global {
  interface Liveblocks {
    UserMeta: { id: string; info: CollaboratorInfo };
    RoomEvent: RoomEvent;
  }
}
