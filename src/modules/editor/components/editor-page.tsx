"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLostConnectionListener, useStatus, useSyncStatus } from "@liveblocks/react";
import { FileLockIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { authClient } from "@/lib/auth-client";
import { LoadingSpinner } from "@/common-components/feedback/loading-spinner";
import type { ArticleDetail } from "@/modules/articles/types";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { useTitleSave } from "@/modules/editor/state/use-title-save";
import { useAccount } from "@/modules/account/components/account-provider";
import { accountPerson } from "@/modules/account/data/account-person";
import { CollaborationRoom } from "@/modules/collaboration/components/collaboration-room";
import { RoomAvatars } from "@/modules/collaboration/components/room-avatars";
import { useAccessEvents } from "@/modules/collaboration/state/use-access-events";
import { useDocumentSynced } from "@/modules/collaboration/state/use-document-synced";
import { useSnapshotSync } from "@/modules/collaboration/state/use-snapshot-sync";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { EditorTopBar, type EditorStatus } from "./editor-top-bar";
import { EditorRail } from "./editor-rail";
import { ShareDialog } from "@/modules/sharing/components/share-dialog";
import type { ArticleAccess } from "@/modules/sharing/types";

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

/** Polls our grants for every role; a role change remounts the room with a fresh token. */
function AccessWorkspace({ article }: { article: ArticleDetail }) {
  const client = useQueryClient();
  const [refused, setRefused] = React.useState<string | null>(null);
  const clearContent = React.useCallback(() => {
    client.removeQueries({ queryKey: ["article", article.id], exact: true });
    void client.invalidateQueries({ queryKey: ["articles"] });
  }, [article.id, client]);
  const access = useQuery({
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
  React.useEffect(() => {
    if (lost) clearContent();
  }, [clearContent, lost]);
  const onRefused = React.useCallback(
    (message: string) => {
      clearContent();
      setRefused(message);
    },
    [clearContent],
  );
  if (lost || refused)
    return (
      <AccessEnded
        message={refused ?? "Your access to this article ended, or the article was removed."}
      />
    );
  const current = access.data ?? article.access;
  return (
    <CollaborationRoom key={current.role} articleId={article.id} onRefused={onRefused}>
      <ArticleWorkspace article={article} access={current} />
    </CollaborationRoom>
  );
}

function AccessEnded({ message }: { message: string }) {
  return (
    <div className="mx-auto w-full max-w-190 px-6 py-16">
      <h1 className="text-heading-xl text-paper">This article isn’t available</h1>
      <p role="alert" className="text-body text-fog mt-4">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => window.location.reload()}>
          Check again
        </Button>
        <Button variant="subtle" nativeButton={false} render={<Link href="/articles" />}>
          Back to articles
        </Button>
      </div>
    </div>
  );
}

function ArticleWorkspace({ article, access }: { article: ArticleDetail; access: ArticleAccess }) {
  const account = useAccount();
  const client = useQueryClient();
  const router = useRouter();
  const { setNavigationGuard } = useWorkspaceChrome();
  const editable = access.canEdit;
  const [railOpen, setRailOpen] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [shareOpen, setShareOpen] = React.useState(false);
  const [content, setContent] = React.useState(article.content);
  const insights = React.useMemo(() => documentInsights(content), [content]);
  const title = useTitleSave(article.id, article.title);
  const refreshLists = React.useCallback(
    () => void client.invalidateQueries({ queryKey: ["articles"] }),
    [client],
  );
  const { schedule, flush } = useSnapshotSync(article.id, editable, refreshLists);
  const synced = useDocumentSynced();
  const connection = useStatus();
  // Sharing changes reconnect the room for a moment; only a lasting loss counts as offline.
  const [lost, setLost] = React.useState(false);
  useLostConnectionListener((event) => setLost(event !== "restored"));
  const syncStatus = useSyncStatus({ smooth: true });
  useAccessEvents(
    editable,
    React.useCallback(
      () => void client.invalidateQueries({ queryKey: ["access", article.id] }),
      [article.id, client],
    ),
  );
  const self = React.useMemo(() => accountPerson(account), [account]);
  const { save: saveTitle, isDirty: titleDirty } = title;

  // Catch the saved copy up with anything a previous session left only in the live document.
  React.useEffect(() => {
    if (synced) void flush({ force: true });
  }, [flush, synced]);

  const leave = React.useCallback(async () => {
    const saved = await saveTitle();
    if (saved) await flush();
    return saved;
  }, [flush, saveTitle]);
  React.useEffect(() => {
    setNavigationGuard(leave);
    function beforeUnload(event: BeforeUnloadEvent) {
      if (titleDirty()) event.preventDefault();
    }
    function guardLink(event: MouseEvent) {
      if (
        !titleDirty() ||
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
      void leave().then((ok) => {
        if (ok) router.push(anchor.pathname + anchor.search);
      });
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", guardLink, true);
    return () => {
      setNavigationGuard(null);
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", guardLink, true);
    };
  }, [leave, router, setNavigationGuard, titleDirty]);

  const status: EditorStatus =
    title.state === "error"
      ? "title-error"
      : !synced || connection === "initial" || connection === "connecting"
        ? "connecting"
        : lost || connection === "disconnected"
          ? "offline"
          : !editable
            ? "live"
            : syncStatus === "synchronizing" || title.state === "saving"
              ? "saving"
              : "saved";
  function jumpToHeading(index: number) {
    document
      .querySelectorAll<HTMLElement>(
        ".livedocs-editor h1, .livedocs-editor h2, .livedocs-editor h3",
      )
      [index]?.scrollIntoView({ block: "center", behavior: "instant" });
    if (window.matchMedia("(max-width: 1023px)").matches) setRailOpen(false);
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <EditorTopBar
        title={title.title}
        status={status}
        role={access.role}
        readOnly={!editable}
        presence={<RoomAvatars self={self} />}
        onBack={async () => {
          if (await leave()) router.push("/articles");
        }}
        railOpen={railOpen}
        onToggleRail={() => setRailOpen((open) => !open)}
        onShare={access.canManageSharing ? () => setShareOpen(true) : undefined}
        downloadHref={access.canDownload ? `/api/articles/${article.id}/download` : undefined}
      />
      {access.canManageSharing ? (
        <ShareDialog
          articleId={article.id}
          title={title.title}
          open={shareOpen}
          onOpenChange={setShareOpen}
          beforeShare={async () => {
            await saveTitle();
            await flush({ force: true });
            return true;
          }}
        />
      ) : null}
      {title.state === "error" ? (
        <div
          role="alert"
          className="bg-danger/8 text-ui text-mist flex flex-wrap items-center gap-3 px-5 py-3"
        >
          <span className="min-w-0 flex-1">
            The title couldn’t be saved. Your writing is still saving live.
          </span>
          <Button variant="outline" size="sm" onClick={() => void saveTitle()}>
            Retry title
          </Button>
        </div>
      ) : null}
      {status === "offline" ? (
        <p role="status" className="bg-obsidian text-ui text-mist px-5 py-3">
          {editable
            ? "You’re offline. Keep writing; your changes sync when the connection returns."
            : "Reconnecting to the live article…"}
        </p>
      ) : null}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <RichTextEditor
          editable={editable}
          title={title.title}
          onTitleChange={title.change}
          onContentChange={(next, local) => {
            setContent(next);
            if (local) schedule();
          }}
          words={insights.words}
          createdAt={article.createdAt}
          ownerName={article.ownerName}
        />
        <EditorRail
          readOnly={!editable}
          open={railOpen}
          onOpenChange={setRailOpen}
          insights={insights}
          onHeadingClick={jumpToHeading}
        />
      </div>
    </div>
  );
}
