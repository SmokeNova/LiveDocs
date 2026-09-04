"use client";

import { CheckIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { PresenceAvatar } from "@/modules/collaboration/components/presence-avatar";
import { FIXTURE_NOW } from "@/modules/articles/data/articles";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import { CommentComposer } from "./comment-composer";
import type { CommentThread } from "../types";
import { useEditorRoom } from "../state/editor-room";

function MentionChip({ name, isSelf = false }: { name: string; isSelf?: boolean }) {
  return (
    <span
      className={cn(
        "rounded-sm px-1 font-medium",
        isSelf ? "bg-violet text-paper" : "bg-violet/12 text-violet-bright",
      )}
    >
      @{name}
    </span>
  );
}

function CommentThreadCard({ thread }: { thread: CommentThread }) {
  const { activeThreadId, setActiveThreadId, toggleResolved, addReply } = useEditorRoom();
  const active = activeThreadId === thread.id;

  return (
    <article
      onClick={() => setActiveThreadId(thread.id)}
      className={cn(
        "bg-obsidian cursor-pointer rounded-xl border p-3",
        "transition-[border-color,box-shadow,opacity] duration-(--duration-fast)",
        thread.resolved && "opacity-60",
        active && !thread.resolved
          ? "border-violet shadow-[0_0_0_3px_--alpha(var(--color-violet)/16%)]"
          : "border-graphite",
      )}
    >
      <header className="flex items-center gap-2">
        <PresenceAvatar person={thread.author} surface="obsidian" size="sm" />
        <span className="text-caption text-bone font-medium whitespace-nowrap">
          {thread.author.name}
        </span>
        <span className="text-meta text-ash whitespace-nowrap">
          {formatRelativeTime(thread.createdAt, FIXTURE_NOW)}
        </span>
        <span className="flex-1" />
        {thread.resolved ? (
          <>
            <CheckIcon aria-hidden="true" className="text-success size-3" strokeWidth={2.5} />
            <span className="sr-only">Resolved</span>
          </>
        ) : null}
      </header>

      <p className="border-violet/40 text-meta text-fog mt-2 truncate border-l-2 pl-2">
        {thread.anchorText}
      </p>

      <p className="text-caption text-mist mt-2 leading-relaxed">{thread.body}</p>

      {thread.replies.map((reply) => (
        <div key={reply.id} className="border-graphite mt-3 border-t pt-3">
          <div className="flex items-center gap-2">
            <PresenceAvatar person={reply.author} surface="obsidian" size="xs" />
            <span className="text-caption text-bone font-medium whitespace-nowrap">
              {reply.author.name}
            </span>
            <span className="text-meta text-ash whitespace-nowrap">
              {formatRelativeTime(reply.createdAt, FIXTURE_NOW)}
            </span>
          </div>
          <p className="text-caption text-mist mt-1.5 leading-relaxed">
            {reply.body}
            {reply.mention ? <MentionChip name={reply.mention} /> : null}
            {reply.bodyAfterMention}
          </p>
        </div>
      ))}

      <div className="mt-3 flex items-center gap-2">
        <Button
          variant="violet-ghost"
          size="sm"
          onClick={(event) => {
            event.stopPropagation();
            setActiveThreadId(thread.id);
          }}
        >
          Reply
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={(event) => {
            event.stopPropagation();
            toggleResolved(thread.id);
          }}
        >
          <CheckIcon aria-hidden="true" />
          {thread.resolved ? "Reopen" : "Resolve"}
        </Button>
      </div>

      {active && !thread.resolved ? (
        <CommentComposer onSubmit={(body) => addReply(thread.id, body)} />
      ) : null}
    </article>
  );
}

export { CommentThreadCard };
