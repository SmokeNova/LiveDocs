import { afterEach, describe, expect, it, vi } from "vitest";
import { DraftSaveQueue } from "@/modules/editor/utils/draft-save-queue";
import { ArticleRequestError } from "@/modules/articles/data/articles-client";
import type { ArticleDetail } from "@/modules/articles/types";
import { accessCapabilities } from "@/modules/sharing/data/article-access";

const article: ArticleDetail = {
  id: crypto.randomUUID(),
  title: "First",
  content: { type: "doc", content: [{ type: "paragraph" }] },
  revision: 1,
  documentMode: "local",
  ownerName: "Owner",
  access: accessCapabilities("Owner", "owner", true),
  createdAt: "2026-10-03T10:00:00Z",
  updatedAt: "2026-10-03T10:00:00Z",
};
afterEach(() => vi.useRealTimers());
describe("Serialized autosave", () => {
  it.each([401, 403, 404])(
    "never retries a permission loss (%i) or drops the draft",
    async (status) => {
      vi.useFakeTimers();
      const persist = vi.fn().mockRejectedValue(new ArticleRequestError(status, "Access ended"));
      const queue = new DraftSaveQueue(article, persist);
      queue.edit({ title: "Local recovery" });
      expect(await queue.flush()).toBe(false);
      queue.edit({ title: "Blocked edit" });
      await vi.advanceTimersByTimeAsync(1000);
      expect(await queue.flush()).toBe(false);
      expect(persist).toHaveBeenCalledTimes(1);
      expect(queue.getSnapshot()).toMatchObject({
        status: "unavailable",
        draft: { title: "Local recovery" },
      });
      expect(queue.isDirty()).toBe(true);
    },
  );
  it("stops follow-up writes when permission refresh pauses an in-flight save", async () => {
    vi.useFakeTimers();
    let resolve!: (value: ArticleDetail) => void;
    const persist = vi.fn(
      () =>
        new Promise<ArticleDetail>((done) => {
          resolve = done;
        }),
    );
    const queue = new DraftSaveQueue(article, persist);
    queue.edit({ title: "First snapshot" });
    const saving = queue.flush();
    queue.edit({ title: "Unsaved second snapshot" });
    queue.pause("Access ended");
    resolve({ ...article, title: "First snapshot", revision: 2 });
    expect(await saving).toBe(false);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(queue.isDirty()).toBe(true);
    expect(queue.getSnapshot()).toMatchObject({
      status: "unavailable",
      draft: { title: "Unsaved second snapshot" },
    });
  });
  it("saves typing during an in-flight request using the new revision", async () => {
    vi.useFakeTimers();
    let resolveFirst!: (value: ArticleDetail) => void;
    const persist = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<ArticleDetail>((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(async (draft, revision) => ({
        ...article,
        ...draft,
        revision: revision + 1,
      }));
    const queue = new DraftSaveQueue(article, persist);
    queue.edit({ title: "Second" });
    const flushed = queue.flush();
    queue.edit({ title: "Third" });
    expect(persist).toHaveBeenCalledTimes(1);
    resolveFirst({ ...article, title: "Second", revision: 2 });
    expect(await flushed).toBe(true);
    expect(persist.mock.calls[1]).toEqual([{ title: "Third", content: article.content }, 2]);
    expect(queue.getSnapshot()).toMatchObject({ status: "saved", revision: 3 });
    expect(queue.isDirty()).toBe(false);
    queue.stop();
  });
  it("preserves a failed draft and retries the same revision", async () => {
    vi.useFakeTimers();
    const persist = vi
      .fn()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce({ ...article, title: "Draft", revision: 2 });
    const queue = new DraftSaveQueue(article, persist);
    queue.edit({ title: "Draft" });
    expect(await queue.flush()).toBe(false);
    expect(queue.getSnapshot()).toMatchObject({
      status: "error",
      revision: 1,
      draft: { title: "Draft" },
    });
    expect(await queue.flush()).toBe(true);
    expect(persist.mock.calls[1][1]).toBe(1);
    queue.stop();
  });
  it("stops on conflicts, including after further typing", async () => {
    vi.useFakeTimers();
    const persist = vi.fn().mockRejectedValue(new ArticleRequestError(409, "Changed elsewhere"));
    const queue = new DraftSaveQueue(article, persist);
    queue.edit({ title: "Local" });
    expect(await queue.flush()).toBe(false);
    queue.edit({ title: "Keep typing" });
    await vi.advanceTimersByTimeAsync(1000);
    expect(await queue.flush()).toBe(false);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(queue.getSnapshot().draft.title).toBe("Keep typing");
    queue.stop();
  });
  it("coalesces a typing burst and avoids blank-title writes", async () => {
    vi.useFakeTimers();
    const persist = vi.fn().mockImplementation(async (draft, revision) => ({
      ...article,
      ...draft,
      revision: revision + 1,
    }));
    const queue = new DraftSaveQueue(article, persist);
    queue.edit({ title: "A" });
    queue.edit({ title: "B" });
    await vi.advanceTimersByTimeAsync(801);
    expect(persist).toHaveBeenCalledTimes(1);
    queue.edit({ title: " " });
    expect(await queue.flush()).toBe(false);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(queue.isDirty()).toBe(true);
    queue.stop();
  });
});
