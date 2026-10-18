import type { Toast, ToastOptions, ToastTone } from "@/modules/shell/types";

// Errors stay longer: they usually ask the reader to do something.
export const TOAST_DURATION: Record<ToastTone, number> = {
  success: 4500,
  info: 4500,
  danger: 7000,
};
// Older toasts leave once the stack is full, so a burst never covers the page.
export const MAX_TOASTS = 3;

/** Fills in a toast's tone and duration from its options. */
export function createToast(options: ToastOptions, id: number): Toast {
  const tone = options.tone ?? "success";
  return { ...options, id, tone, duration: options.duration ?? TOAST_DURATION[tone] };
}

/**
 * Adds a toast to the end of the stack (nearest the corner). A toast with the same `key` is
 * replaced at once instead of stacking, and the oldest visible ones start leaving past the cap.
 */
export function addToast(current: Toast[], toast: Toast): Toast[] {
  const kept = toast.key
    ? current.filter((item) => item.leaving || item.key !== toast.key)
    : current;
  const visible = kept.filter((item) => !item.leaving);
  const overflow = new Set(
    visible.slice(0, Math.max(0, visible.length + 1 - MAX_TOASTS)).map((item) => item.id),
  );
  return [
    ...kept.map((item) => (overflow.has(item.id) ? { ...item, leaving: true } : item)),
    toast,
  ];
}

/** Starts a toast's exit; it stays in the list until its exit animation ends. */
export const dismissToast = (current: Toast[], id: number) =>
  current.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast));

export const removeToast = (current: Toast[], id: number) =>
  current.filter((toast) => toast.id !== id);

/**
 * What screen readers hear: errors interrupt, everything else waits its turn. The visible stack
 * isn't a live region itself, so each toast is read once, by exactly one of these.
 */
export function toastAnnouncements(toasts: Toast[]) {
  const spoken = toasts
    .filter((toast) => !toast.leaving)
    .map((toast) => ({
      id: toast.id,
      urgent: toast.tone === "danger",
      text: toast.description ? `${toast.title}. ${toast.description}` : toast.title,
    }));
  return {
    polite: spoken.filter((item) => !item.urgent),
    assertive: spoken.filter((item) => item.urgent),
  };
}
