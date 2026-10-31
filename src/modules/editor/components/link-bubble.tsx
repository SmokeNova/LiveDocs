"use client";

import * as React from "react";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  LinkIcon,
  PencilIcon,
  UnlinkIcon,
} from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { cn } from "@/lib/utils";
import { safeDocumentUrl } from "@/modules/editor/utils/document-url";
import { openLink } from "@/modules/editor/utils/link-click";
import { ToolbarButton, ToolbarDivider } from "./editor-toolbar";

/** The link element the cursor is in, so the bar sits under the link rather than the caret. */
function linkElement(editor: Editor) {
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest("a[href]") ?? null;
}

/** `https://example.com/a/b` → `example.com/a/b`: the part people recognise. */
const displayUrl = (href: string) => href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * A small bar under the link the cursor is in: the address (which opens it), copy, edit in
 * place and remove. Ctrl/⌘-click opens a link straight from the text.
 */
export function LinkBubble({ editor, scroller }: { editor: Editor; scroller: HTMLElement }) {
  const href = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current.isActive("link") ? String(current.getAttributes("link").href ?? "") : "",
  });
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [error, setError] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  // Moving to another link (or out of one) leaves edit mode.
  const [shownHref, setShownHref] = React.useState(href);
  if (shownHref !== href) {
    setShownHref(href);
    setEditing(false);
    setError("");
    setCopied(false);
  }

  function save() {
    const value = draft.trim();
    if (!value) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!safeDocumentUrl(value)) return setError("Use an http(s), email or phone link.");
    editor.chain().focus().extendMarkRange("link").setLink({ href: value }).run();
    setEditing(false);
  }

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="linkBubble"
      updateDelay={0}
      // Outside the article, so its prose styles never reach the bar.
      appendTo={() => document.body}
      shouldShow={({ editor: current, view }) =>
        current.isEditable && current.isActive("link") && (view.hasFocus() || editing)
      }
      getReferencedVirtualElement={() => {
        const element = linkElement(editor);
        return element ? { getBoundingClientRect: () => element.getBoundingClientRect() } : null;
      }}
      options={{
        placement: "bottom-start",
        offset: 8,
        flip: true,
        shift: { padding: 12 },
        hide: true,
        scrollTarget: scroller,
      }}
      className={cn(
        "not-prose bg-obsidian bg-menu-sheen border-graphite shadow-panel z-30 flex items-center rounded-xl border p-1",
        "max-w-[calc(100vw-24px)]",
      )}
    >
      {editing ? (
        <form
          className="flex w-[min(360px,calc(100vw-40px))] flex-wrap items-center gap-1.5 p-0.5"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <Input
            size="sm"
            autoFocus
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setError("");
            }}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              setEditing(false);
              editor.commands.focus();
            }}
            placeholder="https://example.com"
            aria-label="Link URL"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "link-bubble-error" : undefined}
            spellCheck={false}
            inputMode="url"
            className="min-w-0 flex-1"
          />
          <Button type="submit" variant="primary" size="sm">
            Save
          </Button>
          {error ? (
            <p id="link-bubble-error" role="alert" className="text-meta text-danger w-full px-1">
              {error}
            </p>
          ) : null}
        </form>
      ) : (
        <>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => {
              event.preventDefault();
              openLink(href);
            }}
            className={cn(
              "text-caption text-mist flex h-7 min-w-0 items-center gap-2 rounded-md px-2",
              "hover:text-paper transition-[color,background] duration-(--duration-fast) hover:bg-white/4",
            )}
          >
            <LinkIcon aria-hidden="true" className="text-ash size-3.5 shrink-0" />
            <span className="max-w-60 truncate">{displayUrl(href)}</span>
          </a>
          <ToolbarDivider />
          <ToolbarButton
            label="Open link"
            keys={["Mod", "Click"]}
            side="top"
            onClick={() => openLink(href)}
          >
            <ExternalLinkIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label={copied ? "Copied" : "Copy link"}
            side="top"
            onClick={() =>
              void navigator.clipboard?.writeText(href).then(
                () => setCopied(true),
                () => {},
              )
            }
          >
            {copied ? (
              <CheckIcon aria-hidden="true" className="text-signal-tint" />
            ) : (
              <CopyIcon aria-hidden="true" />
            )}
          </ToolbarButton>
          <ToolbarButton
            label="Edit link"
            side="top"
            onClick={() => {
              setDraft(href);
              setError("");
              setEditing(true);
            }}
          >
            <PencilIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Remove link"
            side="top"
            onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
          >
            <UnlinkIcon aria-hidden="true" />
          </ToolbarButton>
        </>
      )}
    </BubbleMenu>
  );
}
