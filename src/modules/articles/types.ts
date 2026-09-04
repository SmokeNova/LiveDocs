import type { Person, PresenceColorIndex } from "@/modules/collaboration/types";

/** Mirrors the sharing model in the implementation plan. */
export type ArticleRole = "Owner" | "Editor" | "Commenter" | "Viewer";

export type ArticleScope = "all" | "mine" | "shared";

export type ArticleSort = "updated" | "title" | "created";

export type ArticleListItem = {
  id: string;
  title: string;
  snippet: string;
  /** True when the signed-in user owns the article. */
  mine: boolean;
  role: ArticleRole;
  updatedAt: string;
  createdAt: string;
  collaborators: Person[];
  /** Set while someone is in the room right now. */
  livePresence: PresenceColorIndex | null;
};
