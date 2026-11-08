"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLostConnectionListener, useSelf, useStatus, useSyncStatus } from "@realtime/react";
import {
  CloudAlertIcon,
  CloudOffIcon,
  FileLock2Icon,
  FileWarningIcon,
  ShieldAlertIcon,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/common-components/ui/badge";
import { Button } from "@/common-components/ui/button";
import { StatusScreen } from "@/common-components/feedback/status-screen";
import { cn } from "@/lib/utils";
import { LoadingSpinner } from "@/common-components/feedback/loading-spinner";
import type { ArticleDetail } from "@/modules/articles/types";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { useTitleSave } from "@/modules/editor/state/use-title-save";
import { useAccount } from "@/modules/account/components/account-provider";
import { accountPerson } from "@/modules/account/data/account-person";
import { CollaborationRoom } from "@/modules/collaboration/components/collaboration-room";
import { RoomHeadcount } from "@/modules/collaboration/components/room-people";
import { useAccessEvents } from "@/modules/collaboration/state/use-access-events";
import { useDocumentSynced } from "@/modules/collaboration/state/use-document-synced";
import {
  type SnapshotResult,
  useSnapshotSync,
} from "@/modules/collaboration/state/use-snapshot-sync";
import { HeaderSlot } from "@/modules/shell/components/header-slot";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { useActiveHeading } from "@/modules/editor/state/use-active-heading";
import { ArticleTitleControl, EditorHeaderActions, type EditorStatus } from "./editor-header";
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
    // A link opened just before it was shared opens by itself once access arrives.
    refetchInterval: (current) =>
      isMissing(current.state.error) && current.state.errorUpdateCount < ACCESS_RECHECKS
        ? ACCESS_RECHECK_MS
        : false,
    refetchIntervalInBackground: false,
  });
  if (query.data && loaded?.id !== articleId) setLoaded(query.data);
  if (loaded?.id === articleId) return <AccessWorkspace key={articleId} article={loaded} />;
  if (!query.error) return <LoadingSpinner label="Loading article…" />;
  return <ArticleUnavailable error={query.error} retry={query.refetch} />;
}

const ACCESS_RECHECK_MS = 5_000;
/** About ten minutes of rechecks while the tab is visible. */
const ACCESS_RECHECKS = 120;
const isMissing = (error: unknown) => error instanceof ArticleRequestError && error.status === 404;

function ArticleUnavailable({ error, retry }: { error: Error; retry: () => unknown }) {
  const account = useAccount();
  return isMissing(error) ? (
    <StatusScreen
      icon={FileLock2Icon}
      title="You don’t have access to this article"
      description="It may have been deleted, or it was shared with a different email address."
      announce="alert"
      actions={
        <Button variant="primary" nativeButton={false} render={<Link href="/articles" />}>
          Back to articles
        </Button>
      }
      footnote={
        <>
          Signed in as <span className="text-fog break-all">{account.email}</span>. If it’s shared
          with you, it opens here by itself.
        </>
      }
    />
  ) : (
    <StatusScreen
      icon={CloudAlertIcon}
      tone="danger"
      title="This article couldn’t load"
      description={error.message}
      announce="alert"
      actions={
        <>
          <Button variant="primary" onClick={() => void retry()}>
            Try again
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/articles" />}>
            Back to articles
          </Button>
        </>
      }
    />
  );
}

/** Waits between reconnects after a refusal our grants don't explain: about two minutes in all. */
const ROOM_RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000, 30_000, 30_000];

/** How long the room may stay read-only after our grants say the person can edit. */
const STALE_WRITE_ACCESS_MS = 1_000;

/**
 * Polls our grants for every role. Losing write access keeps the same room: the realtime server
 * already made the connection read-only. When our grants allow editing but the room is still
 * read-only (a promotion, possibly landing before this page noticed the downgrade), the grants are
 * re-checked and the room remounts, so the new token request copies the wider grant under the
 * article lock.
 */
function AccessWorkspace({ article }: { article: ArticleDetail }) {
  const client = useQueryClient();
  const [refused, setRefused] = React.useState<string | null>(null);
  const clearContent = React.useCallback(() => {
    client.removeQueries({ queryKey: ["article", article.id], exact: true });
    void client.invalidateQueries({ queryKey: ["articles"] });
  }, [article.id, client]);
  const { notify } = useWorkspaceChrome();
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
  // The editor changes under them on a role change; say why.
  const role = (access.data ?? article.access).role;
  const shownRole = React.useRef(role);
  React.useEffect(() => {
    if (shownRole.current === role) return;
    shownRole.current = role;
    notify({
      title: "Your access changed",
      description:
        role === "Viewer"
          ? "You can now view this article but not edit it."
          : role === "Editor"
            ? "You can now edit this article."
            : "You now own this article.",
      tone: "info",
      key: "access-change",
    });
  }, [notify, role]);
  // Remounts the room when it is read-only although a fresh read of our grants allows editing.
  const [authorizations, setAuthorizations] = React.useState(0);
  const { refetch } = access;
  const reauthorize = React.useCallback(async () => {
    const fresh = await refetch();
    if (fresh.data?.canEdit) setAuthorizations((count) => count + 1);
  }, [refetch]);
  // The realtime server can refuse a connection; our own grants decide whether access ended.
  const [connectAttempt, setConnectAttempt] = React.useState(0);
  const attempts = React.useRef(0);
  const onRefused = React.useCallback(
    async (message: string, retryable: boolean) => {
      if (retryable && attempts.current < ROOM_RETRY_DELAYS_MS.length) {
        const granted = await articleRequest(`/api/articles/${article.id}/access`).then(
          () => true,
          (error: unknown) =>
            !(error instanceof ArticleRequestError && [401, 403, 404].includes(error.status)),
        );
        if (granted) {
          const delay = ROOM_RETRY_DELAYS_MS[attempts.current++];
          setTimeout(() => setConnectAttempt((count) => count + 1), delay);
          return;
        }
      }
      clearContent();
      setRefused(message);
    },
    [article.id, clearContent],
  );
  if (lost || refused)
    return (
      <AccessEnded
        message={refused ?? "Your access to this article ended, or the article was removed."}
      />
    );
  const current = access.data ?? article.access;
  return (
    <CollaborationRoom
      key={`${authorizations}:${connectAttempt}`}
      articleId={article.id}
      onRefused={onRefused}
    >
      <StaleWriteAccess canEdit={current.canEdit} onStale={reauthorize} />
      <ArticleWorkspace article={article} access={current} />
    </CollaborationRoom>
  );
}

/** Reports a room that stays read-only while our grants say this person can edit. */
function StaleWriteAccess({ canEdit, onStale }: { canEdit: boolean; onStale: () => void }) {
  const canWrite = useSelf((self) => self.canWrite);
  const stale = canEdit && canWrite === false;
  React.useEffect(() => {
    if (!stale) return;
    // A grant change may still be arriving from the server; give it a moment.
    const timer = setTimeout(onStale, STALE_WRITE_ACCESS_MS);
    return () => clearTimeout(timer);
  }, [stale, onStale]);
  return null;
}

function AccessEnded({ message }: { message: string }) {
  return (
    <StatusScreen
      icon={ShieldAlertIcon}
      tone="warning"
      title="This article isn’t available"
      description={message}
      announce="alert"
      actions={
        <>
          <Button variant="primary" nativeButton={false} render={<Link href="/articles" />}>
            Back to articles
          </Button>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Check again
          </Button>
        </>
      }
      footnote="If the owner shares it with you again, it will open from your notifications."
    />
  );
}

/** A slim strip above the document for states that need attention but not a new screen. */
function EditorNotice({
  icon: Icon,
  tone,
  children,
  action,
}: {
  icon: LucideIcon;
  tone: "warning" | "danger";
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "text-caption text-mist border-graphite flex min-h-11 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 sm:px-5",
        tone === "danger" ? "bg-danger/8" : "bg-warning/8",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-4 shrink-0", tone === "danger" ? "text-danger" : "text-warning")}
      />
      <span className="min-w-0 flex-1 text-pretty">{children}</span>
      {action}
    </div>
  );
}

function ArticleWorkspace({ article, access }: { article: ArticleDetail; access: ArticleAccess }) {
  const account = useAccount();
  const client = useQueryClient();
  const router = useRouter();
  const { setNavigationGuard, notify } = useWorkspaceChrome();
  // Editing also waits for the room: right after a promotion it may still be read-only until the
  // room remounts, and anything typed there would be dropped with the old room's document.
  const roomWritable = useSelf((self) => self.canWrite) !== false;
  const editable = access.canEdit && roomWritable;
  const [railOpen, setRailOpen] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [shareOpen, setShareOpen] = React.useState(false);
  const [content, setContent] = React.useState(article.content);
  const insights = React.useMemo(() => documentInsights(content), [content]);
  const title = useTitleSave(article.id, article.title);
  // Set when the saved copy (public page, downloads, search) can't take the live document.
  const [snapshotProblem, setSnapshotProblem] = React.useState<string | null>(null);
  const afterSnapshot = React.useCallback(
    (result: SnapshotResult) => {
      setSnapshotProblem(result.problem ?? null);
      void client.invalidateQueries({ queryKey: ["articles"] });
    },
    [client],
  );
  const { schedule, flush } = useSnapshotSync(article.id, editable, afterSnapshot);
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
  const [contentProblem, setContentProblem] = React.useState(false);
  const activeHeading = useActiveHeading(insights.headings, synced);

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
  // The offline notice just disappears on reconnecting; a toast closes the loop once in sync.
  const wasOffline = React.useRef(false);
  React.useEffect(() => {
    if (status === "offline") wasOffline.current = true;
    else if (wasOffline.current && (status === "saved" || status === "live")) {
      wasOffline.current = false;
      notify({
        title: "Back online",
        description: editable ? "Your changes are synced." : "You’re seeing the latest version.",
        key: "connection",
      });
    }
  }, [editable, notify, status]);
  function jumpToHeading(index: number) {
    document
      .querySelectorAll<HTMLElement>(
        ".livedocs-editor h1, .livedocs-editor h2, .livedocs-editor h3",
      )
      [index]?.scrollIntoView({ block: "center", behavior: "instant" });
    if (window.matchMedia("(max-width: 1023px)").matches) setRailOpen(false);
  }
  const details = [
    { label: "Owner", value: <span className="truncate">{article.ownerName}</span> },
    {
      label: "Your access",
      value: (
        <Badge variant={access.role === "Owner" ? "accent" : "neutral"}>
          {editable ? access.role : `${access.role} · view only`}
        </Badge>
      ),
    },
    {
      label: "Created",
      value: (
        <time dateTime={article.createdAt} suppressHydrationWarning>
          {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
            new Date(article.createdAt),
          )}
        </time>
      ),
    },
    { label: "Here now", value: <RoomHeadcount self={self} /> },
  ];
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <HeaderSlot name="center">
        <ArticleTitleControl
          title={title.title}
          status={status}
          role={access.role}
          readOnly={!editable}
          onRename={editable ? title.commit : undefined}
        />
      </HeaderSlot>
      <HeaderSlot name="actions">
        <EditorHeaderActions
          self={self}
          insightsOpen={railOpen}
          onToggleInsights={() => setRailOpen((open) => !open)}
          onShare={access.canManageSharing ? () => setShareOpen(true) : undefined}
          downloadHref={access.canDownload ? `/api/articles/${article.id}/download` : undefined}
        />
      </HeaderSlot>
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
        <EditorNotice
          icon={FileWarningIcon}
          tone="danger"
          action={
            <Button variant="outline" size="sm" onClick={() => void saveTitle()}>
              Retry title
            </Button>
          }
        >
          The title couldn’t be saved. Your writing is still saving live.
        </EditorNotice>
      ) : null}
      {status === "offline" ? (
        <EditorNotice icon={CloudOffIcon} tone="warning">
          {editable
            ? "You’re offline. Keep writing; your changes sync when the connection returns."
            : "Reconnecting to the live article…"}
        </EditorNotice>
      ) : null}
      {snapshotProblem && !contentProblem ? (
        <EditorNotice icon={FileWarningIcon} tone="warning">
          {snapshotProblem === "DOCUMENT_TOO_LARGE"
            ? "This article is longer than LiveDocs can keep a copy of. Your writing is safe here, but the public link, downloads and search still show the last version that fit. Shorten it to bring them up to date."
            : "Part of this article can’t be saved as a copy. Your writing is safe here, but the public link, downloads and search still show the last version that saved."}
        </EditorNotice>
      ) : null}
      {contentProblem ? (
        <EditorNotice
          icon={FileWarningIcon}
          tone="danger"
          action={
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Reload
            </Button>
          }
        >
          This article contains content the editor can’t display, so editing is paused to protect
          it. The last saved copy is unchanged.
        </EditorNotice>
      ) : null}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <RichTextEditor
          articleId={article.id}
          editable={editable}
          onContentChange={(next, local) => {
            setContent(next);
            // While the saved copy is stuck, someone else's edit may fix it, so check again too.
            if (local || snapshotProblem) schedule();
          }}
          onContentProblem={() => setContentProblem(true)}
          words={insights.words}
        />
        <EditorRail
          readOnly={!editable}
          belowToolbar={editable}
          open={railOpen}
          onOpenChange={setRailOpen}
          insights={insights}
          activeHeading={activeHeading}
          details={details}
          onHeadingClick={jumpToHeading}
        />
      </div>
    </div>
  );
}
