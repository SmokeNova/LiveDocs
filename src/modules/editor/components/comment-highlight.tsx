"use client";

import type * as React from "react";

import { cn } from "@/lib/utils";

import { useEditorRoom } from "../state/editor-room";

type CommentHighlightProps = {
  threadId: string;
  children: React.ReactNode;
};

/**
 * Commented text. The highlight follows the text rather than boxing it, so it
 * carries a bottom border and no radius. Resolved threads render no highlight
 * at all unless "Show resolved" is on.
 */
function CommentHighlight({ threadId, children }: CommentHighlightProps) {
  const { threads, activeThreadId, focusThread, showResolved } = useEditorRoom();

  const thread = threads.find((item) => item.id === threadId);
  if (!thread) return <>{children}</>;

  const hidden = thread.resolved && !showResolved;
  const active = activeThreadId === threadId && !thread.resolved;

  return (
    <button
      type="button"
      onClick={() => focusThread(threadId)}
      aria-label={`Open comment thread by ${thread.author.name}`}
      className={cn(
        "cursor-pointer text-left transition-[background,border-color] duration-(--duration-fast)",
        hidden && "border-b-0 bg-transparent",
        !hidden && thread.resolved && "border-smoke border-b border-dotted bg-white/5",
        !hidden && !thread.resolved && "border-b-2",
        !hidden && !thread.resolved && active && "bg-violet/24 border-violet",
        !hidden &&
          !thread.resolved &&
          !active &&
          "bg-violet/16 border-violet/50 hover:bg-violet/24",
      )}
    >
      {children}
    </button>
  );
}

export { CommentHighlight };
