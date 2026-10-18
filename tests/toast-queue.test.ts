import { describe, expect, it } from "vitest";
import {
  addToast,
  createToast,
  dismissToast,
  MAX_TOASTS,
  removeToast,
  TOAST_DURATION,
  toastAnnouncements,
} from "@/modules/shell/utils/toast-queue";
import type { Toast } from "@/modules/shell/types";

const toast = (id: number, extra: Partial<Toast> = {}): Toast => ({
  ...createToast({ title: `Toast ${id}` }, id),
  ...extra,
});

describe("toast queue", () => {
  it("defaults to a success toast and gives errors longer on screen", () => {
    expect(createToast({ title: "Saved" }, 1)).toMatchObject({
      tone: "success",
      duration: TOAST_DURATION.success,
    });
    expect(createToast({ title: "Failed", tone: "danger" }, 2).duration).toBe(
      TOAST_DURATION.danger,
    );
    expect(TOAST_DURATION.danger).toBeGreaterThan(TOAST_DURATION.success);
    expect(createToast({ title: "Custom", duration: 900 }, 3).duration).toBe(900);
  });

  it("adds new toasts nearest the corner and sends the oldest away past the cap", () => {
    let stack: Toast[] = [];
    for (let id = 1; id <= MAX_TOASTS + 1; id++) stack = addToast(stack, toast(id));
    expect(stack.map((item) => item.id)).toEqual([1, 2, 3, 4]);
    expect(stack.filter((item) => !item.leaving).map((item) => item.id)).toEqual([2, 3, 4]);
    expect(stack[0].leaving).toBe(true);
  });

  it("doesn't count toasts that are already leaving towards the cap", () => {
    let stack = [toast(1, { leaving: true }), toast(2), toast(3)];
    stack = addToast(stack, toast(4));
    expect(stack.filter((item) => !item.leaving).map((item) => item.id)).toEqual([2, 3, 4]);
  });

  it("replaces a toast with the same key instead of stacking it", () => {
    let stack = addToast([], toast(1, { key: "upload" }));
    stack = addToast(stack, toast(2));
    stack = addToast(stack, toast(3, { key: "upload" }));
    expect(stack.map((item) => item.id)).toEqual([2, 3]);
    // A keyed toast that is already leaving finishes its exit.
    stack = addToast(dismissToast(stack, 3), toast(4, { key: "upload" }));
    expect(stack.map((item) => [item.id, Boolean(item.leaving)])).toEqual([
      [2, false],
      [3, true],
      [4, false],
    ]);
  });

  it("dismisses into an exit, then removes", () => {
    const stack = dismissToast([toast(1), toast(2)], 1);
    expect(stack.map((item) => Boolean(item.leaving))).toEqual([true, false]);
    expect(removeToast(stack, 1).map((item) => item.id)).toEqual([2]);
  });

  it("announces each toast once: errors assertively, the rest politely, leaving ones not at all", () => {
    const stack = [
      toast(1, { title: "Article deleted", description: "“Draft” is gone." }),
      toast(2, { title: "Download failed", description: "Try again.", tone: "danger" }),
      toast(3, { title: "Your access changed", tone: "info" }),
      toast(4, { title: "Old", leaving: true }),
    ];
    expect(toastAnnouncements(stack)).toEqual({
      polite: [
        { id: 1, urgent: false, text: "Article deleted. “Draft” is gone." },
        { id: 3, urgent: false, text: "Your access changed" },
      ],
      assertive: [{ id: 2, urgent: true, text: "Download failed. Try again." }],
    });
  });
});
