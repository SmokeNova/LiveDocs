"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/common-components/ui/button";
import type { ArticleDetail } from "@/modules/articles/types";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import { DraftSaveQueue } from "@/modules/editor/utils/draft-save-queue";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { useAccount } from "@/modules/account/components/account-provider";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { EditorTopBar } from "./editor-top-bar";
import { EditorRail } from "./editor-rail";

const RichTextEditor = dynamic(
  () => import("./rich-text-editor").then((module) => module.RichTextEditor),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Loading editor"
        className="bg-carbon mx-auto mt-12 h-64 w-3/4 animate-pulse rounded-lg motion-reduce:animate-none"
      />
    ),
  },
);

export function EditorPage({ articleId }: { articleId: string }) {
  const query = useQuery({
    queryKey: ["article", articleId],
    queryFn: ({ signal }) =>
      articleRequest<ArticleDetail>(`/api/articles/${articleId}`, { signal }),
    refetchOnWindowFocus: false,
    retry: (count, error) =>
      !(error instanceof ArticleRequestError && [401, 404].includes(error.status)) && count < 1,
  });
  if (query.data) return <ArticleWorkspace key={articleId} article={query.data} />;
  return (
    <div className="flex h-dvh flex-col">
      <div className="border-graphite bg-carbon h-16 border-b" />
      <main className="mx-auto w-full max-w-190 px-6 py-16">
        {query.error ? (
          <>
            <h1 className="text-heading-xl text-paper">Article unavailable</h1>
            <p role="alert" className="text-body text-fog mt-4">
              {query.error.message}
            </p>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => void query.refetch()}>
                Try again
              </Button>
              <Button variant="subtle" nativeButton={false} render={<Link href="/articles" />}>
                Back to articles
              </Button>
            </div>
          </>
        ) : (
          <div
            aria-label="Loading article"
            aria-busy="true"
            className="bg-carbon h-80 animate-pulse rounded-xl motion-reduce:animate-none"
          />
        )}
      </main>
    </div>
  );
}

function ArticleWorkspace({ article }: { article: ArticleDetail }) {
  const account = useAccount();
  const client = useQueryClient();
  const router = useRouter();
  const { setNavigationGuard } = useWorkspaceChrome();
  const [railOpen, setRailOpen] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [editorGeneration, setEditorGeneration] = React.useState(0);
  const discardOnReload = React.useRef(false);
  const [queue] = React.useState(
    () =>
      new DraftSaveQueue(article, async (draft, revision) => {
        const result = await articleRequest<ArticleDetail>(`/api/articles/${article.id}`, {
          method: "PATCH",
          body: JSON.stringify({ ...draft, revision }),
        });
        client.setQueryData(["article", article.id], result);
        void client.invalidateQueries({ queryKey: ["articles"] });
        return result;
      }),
  );
  const state = React.useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getSnapshot);
  const insights = React.useMemo(
    () => documentInsights(state.draft.content),
    [state.draft.content],
  );
  const recoveryKey = `livedocs:draft:v1:${account.id}:${article.id}`;
  const [recovery, setRecovery] = React.useState<null | {
    title: string;
    content: ArticleDetail["content"];
  }>(() => {
    try {
      const stored = sessionStorage.getItem(recoveryKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.title === "string" && parsed.content?.type === "doc") return parsed;
      }
    } catch {
      /* Recovery is best effort; network acknowledgements remain the durable source. */
    }
    return null;
  });
  React.useEffect(() => {
    setNavigationGuard(queue.flush);
    function beforeUnload(event: BeforeUnloadEvent) {
      if (queue.isDirty() && !discardOnReload.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    function guardLink(event: MouseEvent) {
      if (
        !queue.isDirty() ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (event.target as Element)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.origin !== window.location.origin ||
        anchor.hash
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      void queue.flush().then((ok) => {
        if (ok) router.push(anchor.pathname + anchor.search);
      });
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", guardLink, true);
    return () => {
      queue.stop();
      setNavigationGuard(null);
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", guardLink, true);
    };
  }, [queue, recoveryKey, router, setNavigationGuard]);
  React.useEffect(() => {
    try {
      if (queue.isDirty()) sessionStorage.setItem(recoveryKey, JSON.stringify(state.draft));
      else if (!recovery) sessionStorage.removeItem(recoveryKey);
    } catch {
      /* Private storage can be unavailable. */
    }
  }, [queue, recovery, recoveryKey, state.draft, state.status]);
  function downloadDraft() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state.draft, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `article-${article.id}-draft.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
  function jumpToHeading(index: number) {
    document
      .querySelectorAll<HTMLElement>(
        ".livedocs-editor h1, .livedocs-editor h2, .livedocs-editor h3",
      )
      [index]?.scrollIntoView({ block: "center", behavior: "instant" });
    if (window.matchMedia("(max-width: 1023px)").matches) setRailOpen(false);
  }
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <EditorTopBar
        title={state.draft.title}
        status={state.status}
        onSave={() => void queue.flush()}
        onBack={async () => {
          if (await queue.flush()) router.push("/articles");
        }}
        railOpen={railOpen}
        onToggleRail={() => setRailOpen((open) => !open)}
      />
      {recovery ? (
        <div
          role="status"
          className="bg-obsidian text-ui text-mist flex flex-wrap items-center gap-3 px-5 py-3"
        >
          <span className="flex-1">An unsaved draft from this tab is available.</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              queue.edit(recovery);
              setEditorGeneration((value) => value + 1);
              setRecovery(null);
            }}
          >
            Restore draft
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={() => {
              sessionStorage.removeItem(recoveryKey);
              setRecovery(null);
            }}
          >
            Discard draft
          </Button>
        </div>
      ) : null}
      {state.error ? (
        <div
          role="alert"
          className="bg-danger/8 text-ui text-mist flex flex-wrap items-center gap-3 px-5 py-3"
        >
          <span className="min-w-0 flex-1">{state.error}</span>
          <Button variant="outline" size="sm" onClick={downloadDraft}>
            Download draft
          </Button>
          {state.status === "conflict" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                discardOnReload.current = true;
                sessionStorage.removeItem(recoveryKey);
                window.location.reload();
              }}
            >
              Discard and load latest
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => void queue.flush()}>
              Retry save
            </Button>
          )}
        </div>
      ) : null}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <RichTextEditor
          key={editorGeneration}
          initialContent={state.draft.content}
          title={state.draft.title}
          onTitleChange={(title) => queue.edit({ title })}
          onContentChange={(content) => queue.edit({ content })}
          disabled={article.documentMode !== "local"}
          words={insights.words}
          createdAt={article.createdAt}
        />
        <EditorRail
          open={railOpen}
          onOpenChange={setRailOpen}
          insights={insights}
          onHeadingClick={jumpToHeading}
        />
      </div>
    </div>
  );
}
