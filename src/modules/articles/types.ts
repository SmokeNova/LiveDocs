import type { AvatarPerson, PresenceColorIndex } from "@/modules/collaboration/types";

/** Mirrors the sharing model described in docs/SHARING_SETUP.md. */
export type ArticleRole = "Owner" | "Editor" | "Viewer";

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
  /** Everyone else with access: the owner first, then active members in the order they joined. */
  collaborators: AvatarPerson[];
  /** Set while someone is in the room right now. */
  livePresence: PresenceColorIndex | null;
};

export type ArticleListOptions = {
  scope: ArticleScope;
  q: string;
  sort: ArticleSort;
  direction: "asc" | "desc";
  page: number;
  pageSize: 10 | 25 | 50;
};

export type ArticleList = {
  /** Shared server/client clock for hydration-safe relative timestamps. */
  asOf: string;
  items: ArticleListItem[];
  total: number;
  ownedTotal: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export type ArticleDetail = {
  id: string;
  title: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  content: import("@tiptap/core").JSONContent;
  documentMode: "local" | "collaborative";
  ownerName: string;
  access: import("@/modules/sharing/types").ArticleAccess;
};

export type ExportFormat =
  (typeof import("@/modules/articles/constants").EXPORT_FORMATS)[number]["id"];

/** What every download format is built from: the saved snapshot and its public metadata. */
export type ExportSource = {
  title: string;
  content: import("@tiptap/core").JSONContent;
  ownerName: string;
  updatedAt: string;
};
