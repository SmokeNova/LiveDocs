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
export type ShareRole = "Viewer" | "Editor";
export type SharingState = {
  revision: number;
  publicViewEnabled: boolean;
  allowViewerDownloads: boolean;
  ownerName: string;
  ownerEmail: string;
  ownerImage: string | null;
  shares: {
    id: string;
    email: string;
    /** Display name once the address belongs to a verified account. */
    name: string | null;
    /** Profile photo of that account, if it has one. */
    image: string | null;
    role: ShareRole;
    state: "pending" | "active" | "expired";
    emailStatus: "sent" | "failed" | null;
    emailedAt: string | null;
    expiresAt: string;
  }[];
};
/** What a signed-out recipient sees on signup/login when following an invitation email. */
export type InvitationContext = {
  shareId: string;
  email: string;
  articleId: string;
  title: string;
  inviterName: string;
  role: ShareRole;
  accountExists: boolean;
};
