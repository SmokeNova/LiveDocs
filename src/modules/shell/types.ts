export type ToastTone = "success" | "danger" | "info";

export type ToastOptions = {
  title: string;
  /** One short sentence of detail: who, which file, how to recover. */
  description?: string;
  tone?: ToastTone;
  /** One follow-up, rendered as a yellow text button. Clicking it also dismisses the toast. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds on screen, paused while hovered or focused. Defaults by tone. */
  duration?: number;
  /** A toast with the same key replaces this one instead of stacking (repeated errors). */
  key?: string;
};

export type Toast = Required<Pick<ToastOptions, "title" | "tone" | "duration">> &
  Pick<ToastOptions, "description" | "action" | "key"> & {
    id: number;
    /** Set while the exit animation plays; the toast is removed when it ends. */
    leaving?: boolean;
  };

export type CommandItemKind = "Article" | "Action";
