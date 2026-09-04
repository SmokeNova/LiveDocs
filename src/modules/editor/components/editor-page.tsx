"use client";

import { EditorTopBar } from "./editor-top-bar";
import { RichTextEditor } from "./rich-text-editor";

type EditorPageProps = {
  articleId: string;
  title: string;
  /** The demo document carries prose, threads and presence; others start blank. */
  hasContent: boolean;
  readOnly?: boolean;
  showPresence?: boolean;
};

function EditorPage({
  articleId,
  title,
  hasContent,
  readOnly = false,
  showPresence = true,
}: EditorPageProps) {
  const presenceVisible = showPresence && hasContent;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <EditorTopBar title={title} showPresence={presenceVisible} />
      <RichTextEditor
        key={articleId}
        title={title}
        hasContent={hasContent}
        readOnly={readOnly}
        showPresence={presenceVisible}
      />
    </div>
  );
}

export { EditorPage };
