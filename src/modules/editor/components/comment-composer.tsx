"use client";

import * as React from "react";

import { Button } from "@/common-components/ui/button";
import { Textarea } from "@/common-components/ui/textarea";
import { cn } from "@/lib/utils";

type CommentComposerProps = {
  onSubmit: (body: string) => void;
};

/**
 * Auto-growing composer. `⌘↵` submits; the submit button stays enabled shape
 * but disabled state until there is something to send.
 */
function CommentComposer({ onSubmit }: CommentComposerProps) {
  const [body, setBody] = React.useState("");
  const canSubmit = body.trim().length > 0;

  function submit() {
    if (!canSubmit) return;
    onSubmit(body.trim());
    setBody("");
  }

  return (
    <div
      className={cn(
        "mt-3 rounded-lg border border-white/8 bg-white/2 p-2",
        "transition-[border-color,box-shadow] duration-(--duration-fast)",
        "focus-within:border-violet focus-within:shadow-[0_0_0_3px_--alpha(var(--color-violet)/16%)]",
      )}
      onClick={(event) => event.stopPropagation()}
    >
      <Textarea
        rows={2}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
        placeholder="Add a comment…"
        aria-label="Add a comment"
        className={cn(
          "max-h-40 min-h-8 border-transparent bg-transparent p-0",
          "hover:border-transparent focus-visible:border-transparent focus-visible:shadow-none",
        )}
      />

      <div className="mt-1 flex items-center gap-1">
        <Button variant="subtle" size="icon-xs" aria-label="Mention someone">
          <span aria-hidden="true" className="text-caption">
            @
          </span>
        </Button>
        <span className="flex-1" />
        <Button variant="subtle" size="sm" onClick={() => setBody("")}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" disabled={!canSubmit} onClick={submit}>
          Comment
        </Button>
      </div>
    </div>
  );
}

export { CommentComposer };
