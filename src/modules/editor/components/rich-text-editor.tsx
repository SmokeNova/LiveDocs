"use client";

import * as React from "react";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { cn } from "@/lib/utils";
import { useAccount } from "@/modules/account/components/account-provider";

import { BlankArticleHeader } from "./blank-article";
import { EditorRail } from "./editor-rail";
import { EditorToolbar } from "./editor-toolbar";
import { ReadOnlyBanner } from "./read-only-banner";
import { SampleArticleHeader } from "./sample-article";
import { BLANK_ARTICLE_CONTENT, SAMPLE_ARTICLE_CONTENT } from "../data/article-content";
import { useEditorRoom } from "../state/editor-room";
import {
  CommentThreadMark,
  DocumentVariant,
  PresenceHighlightMark,
  RemoteCaretNode,
} from "../utils/tiptap-extensions";

const EDITOR_EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: {
      autolink: true,
      openOnClick: false,
      HTMLAttributes: { rel: "noopener noreferrer" },
    },
  }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TableKit,
  Image.configure({ allowBase64: false }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  Placeholder.configure({ placeholder: "Start writing…" }),
  DocumentVariant,
  CommentThreadMark,
  PresenceHighlightMark,
  RemoteCaretNode,
];

type CommentMarkStatus = "active" | "default" | "hidden" | "resolved";

function RichTextEditor({
  title,
  hasContent,
  readOnly,
  showPresence,
}: {
  title: string;
  hasContent: boolean;
  readOnly: boolean;
  showPresence: boolean;
}) {
  const account = useAccount();
  const { activeThreadId, focusThread, railOpen, setRailOpen, showResolved, threads } =
    useEditorRoom();

  const initialContent = hasContent ? SAMPLE_ARTICLE_CONTENT : BLANK_ARTICLE_CONTENT;
  const editor = useEditor(
    {
      extensions: EDITOR_EXTENSIONS,
      content: initialContent,
      editable: !readOnly,
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editorProps: {
        attributes: {
          "aria-label": "Article body",
          "aria-multiline": "true",
          class: "livedocs-editor",
          role: "textbox",
          spellcheck: String(account.spellcheck),
        },
        handleClick: (_view, _position, event) => {
          const target = event.target;
          if (!(target instanceof HTMLElement)) return false;

          const comment = target.closest<HTMLElement>("[data-comment-thread]");
          const threadId = comment?.dataset.commentThread;
          if (!threadId) return false;

          focusThread(threadId);
          return false;
        },
      },
    },
    [focusThread, initialContent, readOnly, account.spellcheck],
  );

  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const threadById = new Map(threads.map((thread) => [thread.id, thread]));
    let transaction = editor.state.tr;
    let changed = false;

    editor.state.doc.descendants((node, position) => {
      if (!node.isText) return;

      for (const mark of node.marks) {
        if (mark.type.name !== "commentThread") continue;

        const threadId = String(mark.attrs.threadId);
        const thread = threadById.get(threadId);
        let status: CommentMarkStatus = "default";

        if (!thread || (thread.resolved && !showResolved)) status = "hidden";
        else if (thread.resolved) status = "resolved";
        else if (activeThreadId === threadId) status = "active";

        if (mark.attrs.status === status) continue;

        transaction = transaction
          .removeMark(position, position + node.nodeSize, mark)
          .addMark(position, position + node.nodeSize, mark.type.create({ ...mark.attrs, status }));
        changed = true;
      }
    });

    if (changed) editor.view.dispatch(transaction.setMeta("addToHistory", false));
  }, [activeThreadId, editor, showResolved, threads]);

  return (
    <>
      {readOnly ? <ReadOnlyBanner /> : <EditorToolbar editor={editor} />}

      <div className="relative flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-y-auto">
          <article
            className={cn(
              "mx-auto px-6 pt-16 pb-60 sm:px-12",
              account.editorWidth === "wide" ? "max-w-190" : "max-w-(--prose-measure)",
            )}
          >
            {hasContent ? (
              <SampleArticleHeader title={title} />
            ) : (
              <BlankArticleHeader title={title} readOnly={readOnly} />
            )}
            <EditorContent
              editor={editor}
              aria-busy={editor === null}
              data-presence-visible={showPresence ? "true" : "false"}
              className="prose prose-livedocs max-w-none"
            />
          </article>
        </div>

        <Button
          variant="outline"
          size="icon"
          aria-controls="editor-rail"
          aria-expanded={railOpen}
          aria-label={railOpen ? "Collapse article panel" : "Expand article panel"}
          onClick={() => setRailOpen(!railOpen)}
          className={cn(
            "bg-obsidian absolute top-3 z-30 rounded-full shadow-sm",
            "hover:bg-graphite focus-visible:bg-graphite",
            railOpen
              ? "right-[calc(100%_-_3rem)] md:right-[calc(var(--rail-width)-1rem)]"
              : "right-3",
          )}
        >
          {railOpen ? (
            <ChevronRightIcon aria-hidden="true" />
          ) : (
            <ChevronLeftIcon aria-hidden="true" />
          )}
        </Button>

        {railOpen ? <EditorRail hasContent={hasContent} /> : null}
      </div>
    </>
  );
}

export { RichTextEditor };
