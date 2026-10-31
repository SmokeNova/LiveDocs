"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  ArrowUpDownIcon,
  BellIcon,
  BellOffIcon,
  CheckCheckIcon,
  FilePenLineIcon,
  FileTextIcon,
  RefreshCwIcon,
  UserRoundXIcon,
  type LucideIcon,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/common-components/ui/popover";
import { Badge } from "@/common-components/ui/badge";
import { Button } from "@/common-components/ui/button";
import { Skeleton } from "@/common-components/ui/skeleton";
import { formatRelativeTime, formatRelativeTimeShort } from "@/lib/format";
import { cn } from "@/lib/utils";
import { articleRequest } from "@/modules/articles/data/articles-client";
import type { NotificationList } from "@/modules/notifications/types";
import type { ArticleAccess } from "@/modules/sharing/types";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

type Item = NotificationList["items"][number];
/** Revoked rows carry no title (it is no longer the reader's to see), so they collapse. */
type Entry = { kind: "item"; item: Item } | { kind: "ended"; items: Item[] };

function describe(item: Item) {
  if (item.kind === "role_changed")
    return item.role === "Editor" ? "You can now edit" : "You can now view";
  return item.role === "Editor" ? "Shared with you to edit" : "Shared with you to view";
}

function iconFor(item: Item): LucideIcon {
  if (item.kind === "role_changed") return ArrowUpDownIcon;
  return item.role === "Editor" ? FilePenLineIcon : FileTextIcon;
}

/** Today / Earlier, each with revoked rows folded into one line where the first one appeared. */
function sections(items: Item[]) {
  const today = new Date().toDateString();
  const groups: { label: string; entries: Entry[] }[] = [
    { label: "Today", entries: [] },
    { label: "Earlier", entries: [] },
  ];
  for (const item of items) {
    const group = groups[new Date(item.createdAt).toDateString() === today ? 0 : 1];
    if (item.title) {
      group.entries.push({ kind: "item", item });
      continue;
    }
    const ended = group.entries.find((entry) => entry.kind === "ended");
    if (ended?.kind === "ended") ended.items.push(item);
    else group.entries.push({ kind: "ended", items: [item] });
  }
  return groups.filter((group) => group.entries.length);
}

const rowClass = cn(
  "group/row relative flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left",
  "transition-[background] duration-(--duration-fast) motion-reduce:transition-none",
);

function RowIcon({
  icon: Icon,
  unread,
  muted,
}: {
  icon: LucideIcon;
  unread: boolean;
  muted?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset",
        muted
          ? "text-ash bg-white/3 ring-white/6"
          : unread
            ? "from-signal/18 to-signal/6 text-signal-bright ring-signal/24 bg-linear-to-b"
            : "text-fog bg-white/4 ring-white/7",
      )}
    >
      <Icon className="size-4" strokeWidth={1.8} />
    </span>
  );
}

function When({ iso, unread }: { iso: string; unread: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
      <time
        dateTime={iso}
        title={formatRelativeTime(iso)}
        className="text-meta text-ash tabular-nums"
      >
        {formatRelativeTimeShort(iso)}
      </time>
      {unread ? (
        <span className="bg-signal size-1.5 rounded-full">
          <span className="sr-only">Unread</span>
        </span>
      ) : null}
    </span>
  );
}

type Snapshot = [readonly unknown[], NotificationList | undefined][];

export function NotificationInbox() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const client = useQueryClient();
  const router = useRouter();
  const { canLeave, notify } = useWorkspaceChrome();
  const query = useQuery({
    queryKey: ["notifications", page],
    queryFn: () => articleRequest<NotificationList>(`/api/notifications?page=${page}`),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
  const refresh = () => void client.invalidateQueries({ queryKey: ["notifications"] });
  // Reads show at once on every cached page; a failed request puts the pages back.
  const markRead = async (ids: string[] | "all") => {
    await client.cancelQueries({ queryKey: ["notifications"] });
    const previous = client.getQueriesData<NotificationList>({ queryKey: ["notifications"] });
    const readAt = new Date().toISOString();
    client.setQueriesData<NotificationList>({ queryKey: ["notifications"] }, (list) => {
      if (!list) return list;
      const marked = list.items.filter(
        (item) => !item.readAt && (ids === "all" || ids.includes(item.id)),
      ).length;
      return {
        ...list,
        unread: ids === "all" ? 0 : Math.max(0, list.unread - marked),
        items: list.items.map((item) =>
          !item.readAt && (ids === "all" || ids.includes(item.id)) ? { ...item, readAt } : item,
        ),
      };
    });
    return { previous };
  };
  const restore = (_error: Error, _input: unknown, context?: { previous: Snapshot }) =>
    context?.previous.forEach(([key, data]) => client.setQueryData(key, data));
  const read = useMutation({
    mutationFn: (ids: string[]) =>
      Promise.all(ids.map((id) => articleRequest(`/api/notifications/${id}`, { method: "PATCH" }))),
    onMutate: (ids) => markRead(ids),
    onError: restore,
    onSettled: refresh,
  });
  const readAll = useMutation({
    mutationFn: () => articleRequest(`/api/notifications`, { method: "PATCH" }),
    onMutate: () => markRead("all"),
    onError: restore,
    onSettled: refresh,
  });
  async function openArticle(item: Item) {
    setError("");
    // Opening reads it, whatever the access check finds.
    if (!item.readAt) read.mutate([item.id]);
    try {
      await articleRequest<ArticleAccess>(`/api/articles/${item.articleId}/access`);
      if (!(await canLeave())) return;
      setOpen(false);
      router.push(`/articles/${item.articleId}`);
    } catch {
      setError("This article is no longer available to you.");
      void query.refetch();
    }
  }
  // Access that arrives while the app is open gets a toast; the first load only sets the baseline.
  const seen = useRef<Set<string> | null>(null);
  const openLatest = useRef(openArticle);
  useEffect(() => {
    openLatest.current = openArticle;
  });
  const firstPage = page === 1 ? query.data : undefined;
  useEffect(() => {
    if (!firstPage) return;
    const ids = firstPage.items.map((item) => item.id);
    if (!seen.current) {
      seen.current = new Set(ids);
      return;
    }
    const known = seen.current;
    const fresh = firstPage.items.filter(
      (item) =>
        !known.has(item.id) &&
        !item.readAt &&
        item.title &&
        // The open article already says when your own access to it changes.
        window.location.pathname !== `/articles/${item.articleId}`,
    );
    ids.forEach((id) => known.add(id));
    if (!fresh.length) return;
    const [item] = fresh;
    notify(
      fresh.length === 1
        ? {
            title:
              item.kind === "role_changed"
                ? `Your access to “${item.title}” changed`
                : `“${item.title}” was shared with you`,
            description: item.role === "Editor" ? "You can edit it." : "You can view it.",
            tone: "info",
            key: "inbox",
            action: { label: "Open", onClick: () => void openLatest.current(item) },
          }
        : {
            title: `${fresh.length} articles were shared with you or changed`,
            description: "Open your notifications to see them.",
            tone: "info",
            key: "inbox",
          },
    );
  }, [firstPage, notify]);
  const unread = query.data?.unread ?? 0;
  const items = query.data?.items ?? [];
  const failure = error || (read.error ?? readAll.error)?.message;
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setError("");
          void query.refetch();
        }
      }}
    >
      <PopoverTrigger
        render={<Button variant="subtle" size="icon" className="relative" />}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <BellIcon aria-hidden="true" className="size-4" />
        {unread ? (
          <span className="bg-signal text-void text-micro shadow-count absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-medium tabular-nums">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(400px,calc(100vw-24px))] p-0">
        <PopoverHeader className="justify-between">
          <div className="flex items-center gap-2">
            <PopoverTitle>Notifications</PopoverTitle>
            {unread ? (
              <Badge variant="accent" shape="pill">
                {unread} new
              </Badge>
            ) : null}
          </div>
          <Button
            variant="subtle"
            size="sm"
            disabled={!unread || readAll.isPending}
            onClick={() => readAll.mutate()}
            className={cn(!unread && "invisible")}
          >
            <CheckCheckIcon aria-hidden="true" />
            Mark all read
          </Button>
        </PopoverHeader>
        <div
          className="max-h-[min(460px,64dvh)] overflow-y-auto overscroll-contain p-1.5"
          aria-live="polite"
        >
          {query.isPending ? (
            <div aria-label="Loading notifications" role="status">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="flex items-start gap-3 px-3 py-3">
                  <Skeleton className="size-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2 pt-0.5">
                    <Skeleton className={cn("h-3.5", row % 2 ? "w-3/5" : "w-4/5")} />
                    <Skeleton className="h-3 w-2/5" />
                  </div>
                  <Skeleton className="h-3 w-6" />
                </div>
              ))}
            </div>
          ) : query.error ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <p role="alert" className="text-ui text-bone">
                Notifications couldn’t load
              </p>
              <p className="text-caption text-fog mt-1">{query.error.message}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => void query.refetch()}
              >
                <RefreshCwIcon aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="text-fog grid size-11 place-items-center rounded-xl bg-white/4 ring-1 ring-white/7 ring-inset"
              >
                <BellOffIcon className="size-5" strokeWidth={1.6} />
              </span>
              <p className="text-ui text-bone mt-4 font-medium">You’re all caught up</p>
              <p className="text-caption text-fog mt-1 max-w-64 text-pretty">
                When someone shares an article with you or changes your access, it shows up here.
              </p>
            </div>
          ) : (
            sections(items).map((section) => (
              <section key={section.label} aria-label={section.label}>
                <h3 className="text-meta text-ash px-3 pt-2.5 pb-1 font-medium">{section.label}</h3>
                <ul className="flex flex-col gap-px">
                  {section.entries.map((entry) =>
                    entry.kind === "item" ? (
                      <li key={entry.item.id}>
                        <button
                          type="button"
                          onClick={() => void openArticle(entry.item)}
                          className={cn(
                            rowClass,
                            "cursor-pointer hover:bg-white/5 focus-visible:bg-white/5",
                            !entry.item.readAt && "bg-signal/4",
                          )}
                        >
                          <RowIcon icon={iconFor(entry.item)} unread={!entry.item.readAt} />
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "text-ui block truncate",
                                entry.item.readAt ? "text-mist" : "text-paper font-medium",
                              )}
                            >
                              {entry.item.title}
                            </span>
                            <span className="text-caption text-fog mt-0.5 flex items-center gap-2">
                              {describe(entry.item)}
                            </span>
                          </span>
                          <When iso={entry.item.createdAt} unread={!entry.item.readAt} />
                        </button>
                      </li>
                    ) : (
                      <EndedRow
                        key={entry.items[0].id}
                        items={entry.items}
                        pending={read.isPending}
                        onDismiss={(ids) => read.mutate(ids)}
                      />
                    ),
                  )}
                </ul>
              </section>
            ))
          )}
          {failure ? (
            <p role="alert" className="text-caption text-danger px-3 py-2">
              {failure}
            </p>
          ) : null}
        </div>
        {query.data && query.data.pageCount > 1 ? (
          <div className="border-graphite-soft flex items-center justify-between gap-2 border-t px-3 py-2">
            <Button
              size="sm"
              variant="subtle"
              disabled={page <= 1}
              onClick={() => setPage((v) => v - 1)}
            >
              Newer
            </Button>
            <span className="text-caption text-fog tabular-nums">
              Page {query.data.page} of {query.data.pageCount}
            </span>
            <Button
              size="sm"
              variant="subtle"
              disabled={page >= query.data.pageCount}
              onClick={() => setPage((v) => v + 1)}
            >
              Older
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function EndedRow({
  items,
  pending,
  onDismiss,
}: {
  items: Item[];
  pending: boolean;
  onDismiss: (ids: string[]) => void;
}) {
  const unreadIds = items.filter((item) => !item.readAt).map((item) => item.id);
  // One article can have several notifications (shared, then role changes), so count articles.
  const count = new Set(items.map((item) => item.articleId)).size;
  return (
    <li className={cn(rowClass, "items-center", unreadIds.length && "bg-signal/4")}>
      <RowIcon icon={UserRoundXIcon} unread={false} muted />
      <span className="min-w-0 flex-1">
        <span className={cn("text-ui block", unreadIds.length ? "text-bone" : "text-fog")}>
          {count === 1 ? "An article" : `${count} articles`} no longer shared with you
        </span>
        <span className="text-caption text-ash mt-0.5 block">
          The owner removed your access, or deleted {count === 1 ? "it" : "them"}.
        </span>
      </span>
      {unreadIds.length ? (
        <Button variant="subtle" size="xs" disabled={pending} onClick={() => onDismiss(unreadIds)}>
          Dismiss
        </Button>
      ) : (
        <When iso={items[0].createdAt} unread={false} />
      )}
    </li>
  );
}
