"use client";
import * as React from "react";
import type { JSONContent } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useRoom } from "@realtime/react";
import { useLiveblocksExtension } from "@realtime/react-tiptap";
import { ySyncPluginKey } from "y-prosemirror";
import { LoadingSpinner } from "@/common-components/feedback/loading-spinner";
import { useAccount } from "@/modules/account/components/account-provider";
import { useDocumentSynced } from "@/modules/collaboration/state/use-document-synced";
import { caretOptions } from "@/modules/collaboration/utils/carets";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { EditableImage } from "@/modules/editor/utils/editable-image";
import { LinkClick } from "@/modules/editor/utils/link-click";
import { ImageUpload } from "@/modules/media/utils/image-upload-extension";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { DocumentPage } from "./document-page";
import { EditorToolbar } from "./editor-toolbar";
import { LinkBubble } from "./link-bubble";
import { TableBubble } from "./table-bubble";

const placeholder = Placeholder.configure({
  placeholder: "Start writing, or paste something you’re working on…",
});

/** The article body is the room's live Yjs document; the title lives in the app header. */
export function RichTextEditor({
  articleId,
  editable,
  onContentChange,
  onContentProblem,
  words,
}: {
  articleId: string;
  editable: boolean;
  /** `local` is false for changes that arrived from other people or the initial load. */
  onContentChange: (content: JSONContent, local: boolean) => void;
  /** The live document holds content this schema cannot represent; editing was paused. */
  onContentProblem: () => void;
  words: number;
}) {
  const account = useAccount();
  const synced = useDocumentSynced();
  const updateRef = React.useRef(onContentChange);
  const problemRef = React.useRef(onContentProblem);
  React.useEffect(() => {
    updateRef.current = onContentChange;
    problemRef.current = onContentProblem;
  }, [onContentChange, onContentProblem]);
  const { notify } = useWorkspaceChrome();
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
      extensions: [
        // Writers get the image's remove and alt-text actions; the schema is the same either way.
        ...documentExtensions(!editable, true).map((extension) =>
          editable && extension.name === "image" ? EditableImage : extension,
        ),
        placeholder,
        collaboration,
        ...(editable
          ? [
              LinkClick,
              ImageUpload.configure({
                articleId,
                onError: (error) => notify({ ...error, tone: "danger" }),
              }),
            ]
          : []),
      ],
      editable,
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      enableContentCheck: true,
      onContentError: ({ editor: current, disableCollaboration }) => {
        // Never sync a document this schema cannot represent.
        disableCollaboration();
        current.setEditable(false, false);
        problemRef.current();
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
    // development, and gaining write access remounts it); an editor left on the old room's
    // destroyed document would show nothing and send nothing. Losing write access keeps the room
    // but changes the editor's extensions, so it rebuilds too. Rebuilding is safe: content lives
    // in Yjs.
    [room, account.spellcheck, editable],
  );
  // The bars follow the document as it scrolls inside this element, not the window.
  const [scroller, setScroller] = React.useState<HTMLDivElement | null>(null);
  return (
    <>
      {editable ? <EditorToolbar editor={synced ? editor : null} words={words} /> : null}
      {editable && editor && scroller ? (
        <>
          <LinkBubble editor={editor} scroller={scroller} />
          <TableBubble editor={editor} scroller={scroller} />
        </>
      ) : null}
      <div
        ref={setScroller}
        id="editor-scroll"
        className="bg-void flex min-h-0 flex-1 flex-col overflow-y-auto sm:px-6 sm:py-8 lg:has-[+aside]:pr-[calc(var(--rail-width)+24px)]"
      >
        {synced ? null : <LoadingSpinner label="Opening the live document…" />}
        <DocumentPage hidden={!synced}>
          <EditorContent
            editor={editor}
            aria-busy={!synced}
            aria-readonly={!editable}
            className="prose prose-livedocs max-w-none"
          />
        </DocumentPage>
      </div>
    </>
  );
}
