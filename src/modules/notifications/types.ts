export type NotificationList = {
  unread: number;
  page: number;
  pageCount: number;
  items: {
    id: string;
    articleId: string;
    title: string | null;
    role: "Owner" | "Viewer" | "Editor" | null;
    kind: "access_granted" | "role_changed";
    readAt: string | null;
    createdAt: string;
  }[];
};
