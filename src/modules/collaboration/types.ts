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
};

export type PresenceState = "idle" | "viewing" | "editing";

/** What every client in a room can see about a participant. Set only by the auth endpoint. */
export type CollaboratorInfo = {
  name: string;
  /** `var(--color-collab-N)`; the Tiptap caret applies it as a custom property value. */
  color: string;
  colorIndex: PresenceColorIndex;
};

/** Titles live in Postgres, so a rename is announced to the room rather than synced as CRDT. */
export type RoomEvent = { type: "title"; title: string };

/** The only Liveblocks operations the server needs; tests substitute an in-memory fake. */
export type RoomGateway = {
  ensureRoom(roomId: string): Promise<void>;
  readDocument(roomId: string): Promise<Uint8Array>;
  writeDocument(roomId: string, update: Uint8Array): Promise<void>;
  authorize(
    userId: string,
    info: CollaboratorInfo,
    roomId: string,
    access: "write" | "read",
  ): Promise<{ status: number; body: string }>;
  deleteRoom(roomId: string): Promise<void>;
};

declare global {
  interface Liveblocks {
    UserMeta: { id: string; info: CollaboratorInfo };
    RoomEvent: RoomEvent;
  }
}
