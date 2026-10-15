import type { ArticleDetail } from "@/modules/articles/types";
import { ArticleRequestError } from "@/modules/articles/data/articles-client";

export type Draft = Pick<ArticleDetail, "title" | "content">;
type SaveState = {
  draft: Draft;
  status: "saved" | "unsaved" | "saving" | "error" | "conflict" | "unavailable";
  error: string | null;
  revision: number;
  updatedAt: string;
};
type Persist = (draft: Draft, revision: number) => Promise<ArticleDetail>;

/** Serializes snapshots. An acknowledgement can never mark newer typing as saved. */
export class DraftSaveQueue {
  private snapshot: SaveState;
  private saved: string;
  private listeners = new Set<() => void>();
  private inFlight: Promise<boolean> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private blocked = false;
  constructor(
    article: ArticleDetail,
    private persist: Persist,
  ) {
    const draft = { title: article.title, content: article.content };
    this.snapshot = {
      draft,
      status: "saved",
      error: null,
      revision: article.revision,
      updatedAt: article.updatedAt,
    };
    this.saved = JSON.stringify(draft);
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(values: Partial<SaveState>) {
    this.snapshot = { ...this.snapshot, ...values };
    for (const listener of this.listeners) listener();
  }
  isDirty = () => JSON.stringify(this.snapshot.draft) !== this.saved;
  edit(values: Partial<Draft>) {
    if (this.blocked) return;
    const draft = { ...this.snapshot.draft, ...values };
    this.publish({
      draft,
      status: this.snapshot.status === "conflict" ? "conflict" : "unsaved",
      error: this.snapshot.status === "conflict" ? this.snapshot.error : null,
    });
    clearTimeout(this.timer);
    if (this.snapshot.status !== "conflict")
      this.timer = setTimeout(() => {
        void this.flush();
      }, 800);
  }
  flush = (): Promise<boolean> => {
    clearTimeout(this.timer);
    if (this.inFlight) return this.inFlight;
    if (this.blocked || this.snapshot.status === "conflict") return Promise.resolve(false);
    this.inFlight = this.drain().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  };
  private async drain() {
    while (this.isDirty()) {
      if (this.blocked) return false;
      const draft = this.snapshot.draft;
      if (!draft.title.trim()) {
        this.publish({ status: "error", error: "Give your article a title to save it." });
        return false;
      }
      this.publish({ status: "saving", error: null });
      try {
        const result = await this.persist(draft, this.snapshot.revision);
        this.saved = JSON.stringify(draft);
        this.publish({ revision: result.revision, updatedAt: result.updatedAt });
        if (this.blocked) return false;
      } catch (error) {
        if (this.blocked) return false;
        if (error instanceof ArticleRequestError && [401, 403, 404].includes(error.status)) {
          this.pause(
            "Your editing access ended. Download your local draft, then reopen the article to check access.",
          );
          return false;
        }
        this.publish({
          status:
            error instanceof ArticleRequestError && error.status === 409 ? "conflict" : "error",
          error:
            error instanceof Error
              ? error.message
              : "Your changes could not be saved. Please try again.",
        });
        return false;
      }
    }
    this.publish({ status: "saved", error: null });
    return true;
  }
  stop = () => {
    clearTimeout(this.timer);
  };
  pause = (message: string) => {
    this.blocked = true;
    clearTimeout(this.timer);
    this.publish({ status: "unavailable", error: message });
  };
}
