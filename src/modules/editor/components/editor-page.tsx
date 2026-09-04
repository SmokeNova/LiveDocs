"use client";

import { BlankArticle } from "./blank-article";
import { EditorRail } from "./editor-rail";
import { EditorToolbar } from "./editor-toolbar";
import { EditorTopBar } from "./editor-top-bar";
import { ReadOnlyBanner } from "./read-only-banner";
import { SampleArticle } from "./sample-article";
import { useEditorRoom } from "../state/editor-room";

type EditorPageProps = {
  title: string;
  /** The demo document carries prose, threads and presence; others start blank. */
  hasContent: boolean;
  readOnly?: boolean;
  showPresence?: boolean;
};

function EditorPage({ title, hasContent, readOnly = false, showPresence = true }: EditorPageProps) {
  const { railOpen } = useEditorRoom();
  const presenceVisible = showPresence && hasContent;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <EditorTopBar title={title} showPresence={presenceVisible} />

      {readOnly ? <ReadOnlyBanner /> : <EditorToolbar />}

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-y-auto">
          {/*
            The document floats directly on the canvas — no card, no frame — so
            the prose is the brightest element on screen. 240px of bottom
            padding lets the last line scroll to comfortable eye height.
          */}
          <article className="mx-auto max-w-(--prose-measure) px-12 pt-16 pb-60">
            {hasContent ? <SampleArticle showPresence={presenceVisible} /> : <BlankArticle />}
          </article>
        </div>

        {railOpen ? <EditorRail hasContent={hasContent} /> : null}
      </div>
    </div>
  );
}

export { EditorPage };
