/** What the illustrated article shows; later states keep everything earlier ones added. */
export type SheetState = "draft" | "invite" | "together" | "link" | "download";

export type StoryStep = {
  id: SheetState;
  title: string;
  body: string;
};
