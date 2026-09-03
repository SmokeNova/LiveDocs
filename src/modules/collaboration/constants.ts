import type { PresenceColorIndex } from "./types";

/**
 * Presence colour is dynamic per user, which Tailwind cannot know at build
 * time. Rather than reaching for inline styles, each index maps to a static
 * class that assigns `--presence` — consumers then stay in Tailwind
 * (`bg-(--presence)`, `shadow-[0_0_0_2px_var(--presence)]`).
 *
 * The palette is deliberately violet-free: a collaborator's colour must never
 * be mistaken for an action.
 */
export const PRESENCE_COLOR_CLASS: Record<PresenceColorIndex, string> = {
  1: "[--presence:var(--color-collab-1)]",
  2: "[--presence:var(--color-collab-2)]",
  3: "[--presence:var(--color-collab-3)]",
  4: "[--presence:var(--color-collab-4)]",
  5: "[--presence:var(--color-collab-5)]",
  6: "[--presence:var(--color-collab-6)]",
  7: "[--presence:var(--color-collab-7)]",
  8: "[--presence:var(--color-collab-8)]",
};

/**
 * The surface a presence ring is painted on. The 2px gap ring is filled with
 * the parent surface colour so overlapping avatars separate cleanly.
 */
export const PRESENCE_SURFACE_CLASS = {
  carbon: "[--presence-gap:var(--color-carbon)]",
  obsidian: "[--presence-gap:var(--color-obsidian)]",
  void: "[--presence-gap:var(--color-void)]",
} as const;

export type PresenceSurface = keyof typeof PRESENCE_SURFACE_CLASS;
