import type { Person, PresenceColorIndex } from "@/modules/collaboration/types";
import type { ArticleRole } from "@/modules/articles/types";

export type CommentReply = {
  id: string;
  author: Person;
  createdAt: string;
  body: string;
  /** Name of the person mentioned inside the body, if any. */
  mention?: string;
  bodyAfterMention?: string;
};

export type CommentThread = {
  id: string;
  author: Person;
  createdAt: string;
  /** Snapshot of the text the thread is anchored to. */
  anchorText: string;
  body: string;
  resolved: boolean;
  replies: CommentReply[];
};

export type OutlineItem = {
  id: string;
  tag: "H1" | "H2" | "H3";
  text: string;
  words: number;
  depth: 0 | 1 | 2;
};

export type Contribution = {
  person: Person;
  percentage: number;
  /** Self is rendered in signal; collaborators keep their presence colour. */
  isSelf: boolean;
};

export type ActivityEntry = {
  id: string;
  actor: string;
  action: string;
  target?: string;
  at: string;
  colorIndex: PresenceColorIndex | null;
};

export type Collaborator = {
  person: Person;
  role: ArticleRole;
  live: boolean;
};

export type DocumentStat = {
  key: string;
  label: string;
  value: string;
};
