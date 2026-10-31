"use client";

import * as React from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { CaptionsIcon, XIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common-components/ui/dialog";
import { Label } from "@/common-components/ui/label";
import { Textarea } from "@/common-components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { cn } from "@/lib/utils";

const ALT_MAX = 500;

/** One round action beside the image; its tooltip opens away from the text. */
function ImageAction({
  label,
  danger = false,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="subtle"
            size="icon-sm"
            aria-label={label}
            onClick={onClick}
            className={cn(
              "bg-obsidian shadow-menu text-mist size-8 rounded-full ring-1 ring-white/10 ring-inset",
              "hover:text-paper hover:bg-carbon",
              danger && "hover:text-danger",
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * An image while editing: the picture plus a column of actions just outside its right edge,
 * shown on hover, keyboard focus or selection. Phones have no margin to spare, so the column sits
 * inside the image's top-right corner there.
 */
export function ImageNodeView({
  node,
  selected,
  deleteNode,
  updateAttributes,
}: ReactNodeViewProps) {
  const src = String(node.attrs.src ?? "");
  const alt = String(node.attrs.alt ?? "");
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(alt);
  const [error, setError] = React.useState("");

  function openAlt() {
    setDraft(alt);
    setError("");
    setEditing(true);
  }
  function saveAlt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The dialog is portalled; keep its submit from bubbling into anything around the editor.
    event.stopPropagation();
    const value = draft.trim();
    if (!value) return setError("Describe the image for people who can’t see it.");
    updateAttributes({ alt: value });
    setEditing(false);
  }

  return (
    <NodeViewWrapper
      className="group/image relative mx-auto my-6 w-fit max-w-full"
      data-drag-handle
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- document content, sized by the writer */}
      <img
        src={src}
        alt={alt}
        title={node.attrs.title ?? undefined}
        draggable={false}
        className={cn(
          "m-0! block max-w-full rounded-xl",
          selected && "outline-signal/55 outline-2 outline-offset-3",
        )}
      />
      <div
        contentEditable={false}
        className={cn(
          // The whole strip beside the image keeps the hover, so the pointer can reach the buttons
          // from anywhere along the edge.
          "absolute inset-y-0 left-full flex w-10 flex-col gap-1.5 pl-2",
          "max-sm:top-2 max-sm:right-2 max-sm:bottom-auto max-sm:left-auto max-sm:w-auto max-sm:pl-0",
          "transition-opacity duration-(--duration-fast) ease-(--ease-out) motion-reduce:transition-none",
          "group-focus-within/image:opacity-100 group-hover/image:opacity-100",
          selected || editing ? "opacity-100" : "pointer-events-none opacity-0",
          "group-focus-within/image:pointer-events-auto group-hover/image:pointer-events-auto",
        )}
      >
        <ImageAction label="Remove image" danger onClick={deleteNode}>
          <XIcon aria-hidden="true" className="size-4" />
        </ImageAction>
        <ImageAction label="Edit alt text" onClick={openAlt}>
          <CaptionsIcon aria-hidden="true" className="size-4" />
        </ImageAction>
      </div>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="w-[440px]">
          <form onSubmit={saveAlt} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>Alt text</DialogTitle>
              <DialogDescription>
                Read aloud by screen readers and shown if the image can’t load. Say what it shows,
                in a sentence.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a thumbnail of the same image */}
              <img
                src={src}
                alt=""
                className="bg-carbon size-16 shrink-0 rounded-lg object-cover ring-1 ring-white/8"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Label htmlFor="image-alt" className="sr-only">
                  Alt text
                </Label>
                <Textarea
                  id="image-alt"
                  autoFocus
                  rows={3}
                  maxLength={ALT_MAX}
                  value={draft}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    setError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  placeholder="A team planning board with three columns of sticky notes"
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby="image-alt-help"
                  className="text-ui min-h-20"
                />
                <p
                  id="image-alt-help"
                  role={error ? "alert" : undefined}
                  className={cn(
                    "text-meta flex justify-between gap-3",
                    error ? "text-danger" : "text-ash",
                  )}
                >
                  <span>{error || "Enter saves; Shift+Enter adds a line."}</span>
                  <span className="text-ash tabular-nums">
                    {draft.length}/{ALT_MAX}
                  </span>
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="subtle" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save alt text
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </NodeViewWrapper>
  );
}
