import type { ArticleRole } from "@/modules/articles/types";

export type ArticleAccess = {
  role: ArticleRole;
  source: "owner" | "grant" | "public";
  canRead: true;
  canEdit: boolean;
  canManageSharing: boolean;
  canDelete: boolean;
  canDownload: boolean;
};
export type SharingState = {
  revision: number;
  publicViewEnabled: boolean;
  allowViewerDownloads: boolean;
  ownerName: string;
  shares: {
    id: string;
    email: string;
    role: "Viewer" | "Editor";
    state: "pending" | "active" | "revoked" | "expired";
    delivery: "queued" | "accepted" | "failed" | "unknown" | null;
    canRetryEmail: boolean;
    expiresAt: string;
  }[];
};
export type InvitationStatus = {
  state: "available" | "wrong_account" | "unavailable";
  articleId?: string;
};
