export type ToastTone = "success" | "danger";

export type Toast = {
  id: number;
  message: string;
  tone: ToastTone;
};

export type CommandItemKind = "Article" | "Action";
