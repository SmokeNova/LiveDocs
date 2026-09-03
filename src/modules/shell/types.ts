import type { Person } from "@/modules/collaboration/types";

export type NotificationKind = "mention" | "comment" | "invite" | "resolved";

export type WorkspaceNotification = {
  id: string;
  kind: NotificationKind;
  actor: Person;
  /** The verb phrase between the actor's name and the article title. */
  action: string;
  articleId: string;
  articleTitle: string;
  /** Optional excerpt of the comment that triggered this. */
  quote?: string;
  createdAt: string;
  read: boolean;
};

export type ToastTone = "success" | "danger";

export type Toast = {
  id: number;
  message: string;
  tone: ToastTone;
};

export type CommandItemKind = "Article" | "Action";
