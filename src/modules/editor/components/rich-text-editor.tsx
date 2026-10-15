"use client";
import * as React from "react";
import type { JSONContent } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useAccount } from "@/modules/account/components/account-provider";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { cn } from "@/lib/utils";
import { EditorToolbar } from "./editor-toolbar";

const extensions = [
  ...documentExtensions(),
  Placeholder.configure({ placeholder: "Start writing, or paste something you’re working on…" }),
];
export function RichTextEditor({
  initialContent,
  title,
  onTitleChange,
  onContentChange,
  disabled,
  words,
  createdAt,
  ownerName,
}: {
  initialContent: JSONContent;
  title: string;
  onTitleChange: (title: string) => void;
  onContentChange: (content: JSONContent) => void;
  disabled: boolean;
  words: number;
  createdAt: string;
  ownerName: string;
}) {
  const account = useAccount();
  const updateRef = React.useRef(onContentChange);
  React.useEffect(() => {
    updateRef.current = onContentChange;
  }, [onContentChange]);
  const editor = useEditor({
    extensions,
    content: initialContent,
    editable: !disabled,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    enableContentCheck: true,
    onUpdate: ({ editor: current }) => updateRef.current(current.getJSON()),
    editorProps: {
      attributes: {
        "aria-label": "Article body",
        "aria-multiline": "true",
        class: "livedocs-editor",
        role: "textbox",
        spellcheck: String(account.spellcheck),
      },
    },
  });
  React.useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);
  React.useEffect(() => {
    editor?.view.dom.setAttribute("spellcheck", String(account.spellcheck));
  }, [account.spellcheck, editor]);
  return (
    <>
      <EditorToolbar editor={disabled ? null : editor} />
      <div
        id="editor-scroll"
        className="min-h-0 flex-1 overflow-y-auto lg:has-[+aside]:pr-(--rail-width)"
      >
        <article
          className={cn(
            "mx-auto px-6 pt-10 pb-40 sm:px-10 sm:pt-14",
            account.editorWidth === "wide" ? "max-w-210" : "max-w-190",
          )}
        >
          <label htmlFor="article-title" className="sr-only">
            Article title
          </label>
          <textarea
            id="article-title"
            aria-label="Article title"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Untitled"
            maxLength={200}
            rows={1}
            disabled={disabled}
            className="text-heading-xl sm:text-title text-paper placeholder:text-ash block field-sizing-content w-full resize-none overflow-hidden rounded-sm bg-transparent font-medium outline-none focus-visible:shadow-none"
          />
          <div className="text-caption text-ash mt-4 mb-10 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-fog">{ownerName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {words} {words === 1 ? "word" : "words"}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={createdAt}>
              Created{" "}
              {new Intl.DateTimeFormat("en", {
                month: "short",
                day: "numeric",
                timeZone: "Asia/Karachi",
              }).format(new Date(createdAt))}
            </time>
          </div>
          {disabled ? (
            <p role="status" className="text-ui text-fog mb-6">
              Editing is paused. You can recover your local draft above.
            </p>
          ) : null}
          <EditorContent
            editor={editor}
            aria-busy={!editor}
            className="prose prose-livedocs max-w-none"
          />
        </article>
      </div>
    </>
  );
}
