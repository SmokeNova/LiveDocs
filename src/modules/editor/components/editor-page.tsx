"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileLockIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { authClient } from "@/lib/auth-client";
import { LoadingSpinner } from "@/common-components/feedback/loading-spinner";
import type { ArticleDetail } from "@/modules/articles/types";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import { DraftSaveQueue } from "@/modules/editor/utils/draft-save-queue";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { useAccount } from "@/modules/account/components/account-provider";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { EditorTopBar } from "./editor-top-bar";
import { EditorRail } from "./editor-rail";
import { ShareDialog } from "@/modules/sharing/components/share-dialog";
import type { ArticleAccess } from "@/modules/sharing/types";
import { ArticleReader } from "@/modules/editor/components/article-reader";

const RichTextEditor = dynamic(
  () => import("./rich-text-editor").then((module) => module.RichTextEditor),
  {
    ssr: false,
    loading: () => <LoadingSpinner label="Preparing editor…" />,
  },
);

export function EditorPage({ articleId }: { articleId: string }) {
  const [loaded, setLoaded] = React.useState<ArticleDetail | null>(null);
  const query = useQuery({
    enabled: loaded?.id !== articleId,
    queryKey: ["article", articleId],
    queryFn: ({ signal }) =>
      articleRequest<ArticleDetail>(`/api/articles/${articleId}`, { signal }),
    refetchOnWindowFocus: false,
    retry: (count, error) =>
      !(error instanceof ArticleRequestError && [401, 404].includes(error.status)) && count < 1,
  });
  if (query.data && loaded?.id !== articleId) setLoaded(query.data);
  if (loaded?.id === articleId) return <AccessWorkspace key={articleId} article={loaded} />;
  if (!query.error) return <LoadingSpinner label="Loading article…" />;
  return <ArticleUnavailable articleId={articleId} error={query.error} retry={query.refetch} />;
}

/** A shared link opened in the wrong account is the common cause, so offer switching. */
function ArticleUnavailable({
  articleId,
  error,
  retry,
}: {
  articleId: string;
  error: Error;
  retry: () => unknown;
}) {
  const account = useAccount();
  const router = useRouter();
  const [switching, setSwitching] = React.useState(false);
  const missing = error instanceof ArticleRequestError && error.status === 404;
  async function switchAccount() {
    setSwitching(true);
    await authClient.signOut().catch(() => undefined);
    router.replace(`/login?next=${encodeURIComponent(`/articles/${articleId}`)}`);
    router.refresh();
  }
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <span
        aria-hidden="true"
        className="bg-graphite text-fog grid size-12 place-items-center rounded-xl"
      >
        <FileLockIcon className="size-5" strokeWidth={1.7} />
      </span>
      <h1 className="text-heading text-paper mt-5 font-medium text-balance">
        {missing ? "You don’t have access to this article" : "This article couldn’t load"}
      </h1>
      <p role="alert" className="text-body-sm text-fog mt-3 text-pretty">
        {missing ? (
          <>
            It may have been deleted, or it was shared with a different email. You’re signed in as{" "}
            <span className="text-bone break-all">{account.email}</span>.
          </>
        ) : (
          error.message
        )}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {missing ? (
          <Button variant="outline" disabled={switching} onClick={() => void switchAccount()}>
            {switching ? "Signing out…" : "Switch account"}
          </Button>
        ) : (
          <Button variant="outline" onClick={() => void retry()}>
            Try again
          </Button>
        )}
        <Button variant="subtle" nativeButton={false} render={<Link href="/articles" />}>
          Back to articles
        </Button>
      </div>
    </div>
  );
}

function AccessWorkspace({ article }: { article: ArticleDetail }) {
  const client = useQueryClient();
  const clearContent = React.useCallback(() => {
    client.removeQueries({ queryKey: ["article", article.id], exact: true });
    void client.invalidateQueries({ queryKey: ["articles"] });
  }, [article.id, client]);
  const access = useQuery({
    enabled: article.access.canEdit,
    queryKey: ["access", article.id],
    queryFn: () => articleRequest<ArticleAccess>(`/api/articles/${article.id}/access`),
    initialData: article.access,
    refetchInterval: (query) =>
      query.state.error instanceof ArticleRequestError &&
      [401, 403, 404].includes(query.state.error.status)
        ? false
        : 30_000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const lost =
    access.error instanceof ArticleRequestError && [401, 403, 404].includes(access.error.status);
  if (!article.access.canEdit)
    return (
      <ArticleReader
        initial={{ ...article, canDownload: article.access.canDownload }}
        onAccessLost={clearContent}
      />
    );
  return (
    <ArticleWorkspace article={article} access={lost ? null : (access.data ?? article.access)} />
  );
}

function ArticleWorkspace({
  article,
  access,
}: {
  article: ArticleDetail;
  access: ArticleAccess | null;
}) {
  const account = useAccount();
  const client = useQueryClient();
  const router = useRouter();
  const { setNavigationGuard } = useWorkspaceChrome();
  const [railOpen, setRailOpen] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [editorGeneration, setEditorGeneration] = React.useState(0);
  const [shareOpen, setShareOpen] = React.useState(false);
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
  const accessEnded = !access?.canEdit || state.status === "unavailable";
  React.useEffect(() => {
    if (!access?.canEdit)
      queue.pause("Your editing access ended. Download your local draft before leaving.");
    if (!access || state.status === "unavailable") {
      client.removeQueries({ queryKey: ["article", article.id], exact: true });
      void client.invalidateQueries({ queryKey: ["articles"] });
    }
  }, [access, article.id, client, queue, state.status]);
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
    setNavigationGuard(accessEnded ? async () => true : queue.flush);
    function beforeUnload(event: BeforeUnloadEvent) {
      if (queue.isDirty() && !discardOnReload.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    function guardLink(event: MouseEvent) {
      if (
        accessEnded ||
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
  }, [accessEnded, queue, recoveryKey, router, setNavigationGuard]);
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
  if (accessEnded) {
    if (access && !queue.isDirty())
      return (
        <ArticleReader
          initial={{
            ...article,
            ...state.draft,
            updatedAt: state.updatedAt,
            canDownload: access.canDownload,
          }}
        />
      );
    return (
      <div className="mx-auto w-full max-w-190 px-6 py-16">
        <h1 className="text-heading-xl text-paper">Editing access ended</h1>
        <p role="alert" className="text-body text-fog mt-4">
          {state.error ?? "You can no longer edit this article."}
        </p>
        <p className="text-ui text-fog mt-3">
          {queue.isDirty()
            ? "Your unsaved text remains on this device. Download it before leaving."
            : "Reopen the article to check your current viewing access."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {queue.isDirty() ? (
            <Button variant="outline" onClick={downloadDraft}>
              Download local draft
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => window.location.reload()}>
            Check viewing access
          </Button>
          <Button variant="subtle" onClick={() => router.push("/articles")}>
            Back to articles
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <EditorTopBar
        title={state.draft.title}
        status={state.status}
        onSave={() => void queue.flush()}
        onBack={async () => {
          if (await queue.flush()) router.push("/articles");
        }}
        railOpen={railOpen}
        onToggleRail={() => setRailOpen((open) => !open)}
        role={access?.role}
        onShare={access?.canManageSharing ? () => setShareOpen(true) : undefined}
      />
      {access?.canManageSharing ? (
        <ShareDialog
          articleId={article.id}
          title={state.draft.title}
          open={shareOpen}
          onOpenChange={setShareOpen}
          beforeShare={queue.flush}
        />
      ) : null}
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
          ownerName={article.ownerName}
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
