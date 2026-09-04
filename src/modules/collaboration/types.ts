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
