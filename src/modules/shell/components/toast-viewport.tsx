"use client";

import { cn } from "@/lib/utils";

import { useWorkspaceChrome } from "../state/workspace-chrome";

/**
 * Design-phase toast surface. It exists so the visual language is defined; the
 * functional build swaps this for `sonner` with the same tokens.
 */
function ToastViewport() {
  const { toasts } = useWorkspaceChrome();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-4 bottom-4 z-60 flex flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "bg-obsidian border-graphite pointer-events-auto flex min-w-[220px] shadow-xl",
            "items-center gap-2.5 rounded-xl border px-3.5 py-3",
            "animate-in fade-in-0 slide-in-from-bottom-2 duration-(--duration-slow) ease-(--ease-out)",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "w-0.5 self-stretch rounded-full",
              toast.tone === "danger" ? "bg-danger" : "bg-success",
            )}
          />
          <span className="text-caption text-bone font-medium">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}

export { ToastViewport };
