"use client";

import * as React from "react";
import { XIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { cn } from "@/lib/utils";

import { useWorkspaceChrome } from "../state/workspace-chrome";
import type { Toast, ToastTone } from "../types";
import { toastAnnouncements } from "../utils/toast-queue";

const SURFACE: Record<ToastTone, string> = {
  // Success is the product's own signal: a yellow seal, its light and a yellow countdown.
  success: "bg-toast-success before:from-signal/40",
  danger: "bg-toast-danger before:from-danger/40",
  info: "bg-toast-info before:from-paper/12",
};
const TILE: Record<ToastTone, string> = {
  success: "bg-signal/10 ring-signal/22",
  danger: "bg-danger/10 ring-danger/24",
  info: "bg-white/4 ring-white/8",
};
const SEAL: Record<ToastTone, string> = {
  success: "bg-signal-seal text-void shadow-action",
  danger: "bg-danger text-void shadow-action",
  info: "bg-mist text-void",
};
const TIMER: Record<ToastTone, string> = {
  success: "bg-signal/70",
  danger: "bg-danger/60",
  info: "bg-fog/50",
};

/** Hand-drawn so the check can draw itself in (`pathLength` lets the dash run from 0 to 1). */
function SealGlyph({ tone }: { tone: ToastTone }) {
  if (tone === "success")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5">
        <path
          d="M4.25 8.4 6.9 11l4.85-5.5"
          pathLength={1}
          stroke="currentColor"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-check-draw motion-reduce:animate-none"
        />
      </svg>
    );
  // Danger is an exclamation mark, info the same glyph turned over.
  const [line, dot] = tone === "danger" ? ["M8 4.25v4.5", 11.75] : ["M8 7.25v4.5", 4.25];
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5">
      <path d={line} stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" />
      <circle cx="8" cy={dot} r="1.25" fill="currentColor" />
    </svg>
  );
}

function ToastCard({
  toast,
  onDismiss,
  onRemove,
}: {
  toast: Toast;
  onDismiss: (id: number) => void;
  onRemove: (id: number) => void;
}) {
  const { id, tone, title, description, action, duration, leaving } = toast;
  return (
    <li
      onAnimationEnd={(event) => {
        // The seal, check and countdown animate inside; only the card's own exit removes it.
        if (event.target === event.currentTarget && leaving) onRemove(id);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onDismiss(id);
      }}
      className={cn(
        "bg-obsidian pointer-events-auto relative isolate overflow-hidden rounded-xl",
        "shadow-panel ring-1 ring-white/8 ring-inset",
        // A fine lit edge along the top, strongest above the seal.
        "before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-linear-to-r before:to-transparent before:to-70%",
        SURFACE[tone],
        leaving
          ? "animate-toast-out motion-reduce:animate-toast-fade-out pointer-events-none"
          : "animate-toast-in motion-reduce:animate-toast-fade-in",
      )}
    >
      <div className="flex items-start gap-3 py-3 pr-2 pl-3">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset",
            TILE[tone],
          )}
        >
          <span
            className={cn(
              "animate-seal-in grid size-5 place-items-center rounded-full motion-reduce:animate-none",
              SEAL[tone],
            )}
          >
            <SealGlyph tone={tone} />
          </span>
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-ui text-bone font-medium break-words">{title}</p>
          {description ? (
            <p className="text-caption text-fog mt-0.5 line-clamp-2 break-words">{description}</p>
          ) : null}
          {action ? (
            <Button
              variant="link"
              size="xs"
              onClick={() => {
                action.onClick();
                onDismiss(id);
              }}
              className="text-caption mt-1.5 -ml-2 font-medium"
            >
              {action.label}
            </Button>
          ) : null}
        </div>
        <Button
          variant="subtle"
          size="icon-sm"
          aria-label="Dismiss notification"
          onClick={() => onDismiss(id)}
          className="text-ash shrink-0"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      {/* The countdown. Its own animation end dismisses the toast, so pausing it pauses both. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/4">
        <span
          style={{ "--toast-duration": `${duration}ms` } as React.CSSProperties}
          onAnimationEnd={() => onDismiss(id)}
          className={cn(
            "animate-toast-timer block h-full origin-left",
            "group-focus-within/toasts:[animation-play-state:paused] group-hover/toasts:[animation-play-state:paused]",
            TIMER[tone],
          )}
        />
      </span>
    </li>
  );
}

/**
 * Bottom-right stack of transient confirmations and errors. Newest sits nearest the corner;
 * hovering or focusing the stack pauses every countdown so nothing leaves while it's being read.
 */
function ToastViewport() {
  const { toasts, dismiss, removeToast } = useWorkspaceChrome();
  const { polite, assertive } = toastAnnouncements(toasts);

  return (
    <section
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-60 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-(--toast-width)"
    >
      {/* Always mounted, so a toast added to either is announced; errors interrupt. */}
      <div role="status" className="sr-only">
        {polite.map((item) => (
          <p key={item.id}>{item.text}</p>
        ))}
      </div>
      <div role="alert" className="sr-only">
        {assertive.map((item) => (
          <p key={item.id}>{item.text}</p>
        ))}
      </div>
      <ol className="group/toasts flex flex-col gap-2">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} onRemove={removeToast} />
        ))}
      </ol>
    </section>
  );
}

export { ToastViewport };
