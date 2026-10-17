"use client";
import * as React from "react";
import type { JSONContent } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useRoom } from "@liveblocks/react";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import { ySyncPluginKey } from "y-prosemirror";
import { LoadingSpinner } from "@/common-components/feedback/loading-spinner";
import { useAccount } from "@/modules/account/components/account-provider";
import { useDocumentSynced } from "@/modules/collaboration/state/use-document-synced";
import { caretOptions } from "@/modules/collaboration/utils/carets";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { cn } from "@/lib/utils";
import { EditorToolbar } from "./editor-toolbar";

const placeholder = Placeholder.configure({
  placeholder: "Start writing, or paste something you’re working on…",
});

/** The article body is the room's live Yjs document; only the title is saved over HTTP. */
export function RichTextEditor({
  editable,
  title,
  onTitleChange,
  onContentChange,
  words,
  createdAt,
  ownerName,
}: {
  editable: boolean;
  title: string;
  onTitleChange: (title: string) => void;
  /** `local` is false for changes that arrived from other people or the initial load. */
  onContentChange: (content: JSONContent, local: boolean) => void;
  words: number;
  createdAt: string;
  ownerName: string;
}) {
  const account = useAccount();
  const synced = useDocumentSynced();
  const updateRef = React.useRef(onContentChange);
  React.useEffect(() => {
    updateRef.current = onContentChange;
  }, [onContentChange]);
  const room = useRoom();
  const liveblocks = useLiveblocksExtension({ comments: false, mentions: false });
  const collaboration = liveblocks.extend({
    addExtensions() {
      return (this.parent?.() ?? []).map((extension) =>
        extension.name === "collaborationCaret" ? extension.configure(caretOptions) : extension,
      );
    },
  });
  const editor = useEditor(
    {
      extensions: [...documentExtensions(!editable, true), placeholder, collaboration],
      editable,
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      enableContentCheck: true,
      onContentError: ({ editor: current, disableCollaboration }) => {
        // Never sync a document this schema cannot represent.
        disableCollaboration();
        current.setEditable(false, false);
      },
      onUpdate: ({ editor: current, transaction }) =>
        updateRef.current(current.getJSON(), !transaction.getMeta(ySyncPluginKey)?.isChangeOrigin),
      editorProps: {
        attributes: {
          "aria-label": "Article body",
          "aria-multiline": "true",
          class: "livedocs-editor",
          role: "textbox",
          spellcheck: String(account.spellcheck),
        },
      },
    },
    // The room can be replaced after the first render (React re-runs the RoomProvider's effect in
    // development, and a role change remounts it); an editor left on the old room's destroyed
    // document would show nothing and send nothing. Rebuilding is safe: content lives in Yjs.
    [room, account.spellcheck],
  );
  return (
    <>
      {editable ? <EditorToolbar editor={synced ? editor : null} /> : null}
      <div
        id="editor-scroll"
        className="min-h-0 flex-1 overflow-y-auto lg:has-[+aside]:pr-(--rail-width)"
      >
        {synced ? null : <LoadingSpinner label="Opening the live document…" />}
        <article
          className={cn(
            "mx-auto px-6 pt-10 pb-40 sm:px-10 sm:pt-14",
            account.editorWidth === "wide" ? "max-w-210" : "max-w-190",
            !synced && "hidden",
          )}
        >
          {editable ? (
            <>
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
                className="text-heading-xl sm:text-title text-paper placeholder:text-ash block field-sizing-content w-full resize-none overflow-hidden rounded-sm bg-transparent font-medium outline-none focus-visible:shadow-none"
              />
            </>
          ) : (
            <h1 className="text-heading-xl sm:text-title text-paper font-medium break-words">
              {title}
            </h1>
          )}
          <div className="text-caption text-ash mt-4 mb-10 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-fog">{ownerName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {words} {words === 1 ? "word" : "words"}
            </span>
            <span aria-hidden="true">·</span>
            {/* The reader's own time zone; the server render may differ by a day. */}
            <time dateTime={createdAt} suppressHydrationWarning>
              Created{" "}
              {new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
                new Date(createdAt),
              )}
            </time>
          </div>
          <EditorContent
            editor={editor}
            aria-busy={!synced}
            aria-readonly={!editable}
            className="prose prose-livedocs max-w-none"
          />
        </article>
      </div>
    </>
  );
}
