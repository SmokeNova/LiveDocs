"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { BellIcon, FileTextIcon, UserRoundXIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/common-components/ui/popover";
import { Button } from "@/common-components/ui/button";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { articleRequest } from "@/modules/articles/data/articles-client";
import type { NotificationList } from "@/modules/notifications/types";
import type { ArticleAccess } from "@/modules/sharing/types";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

type Item = NotificationList["items"][number];

function describe(item: Item) {
  if (!item.title) return "Your access to this article has ended";
  if (item.kind === "role_changed")
    return item.role === "Editor" ? "You can now edit" : "You can now view";
  return item.role === "Editor" ? "Shared with you to edit" : "Shared with you to view";
}

export function NotificationInbox() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const client = useQueryClient();
  const router = useRouter();
  const { canLeave } = useWorkspaceChrome();
  const query = useQuery({
    queryKey: ["notifications", page],
    queryFn: () => articleRequest<NotificationList>(`/api/notifications?page=${page}`),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
  const read = useMutation({
    mutationFn: (id: string) => articleRequest(`/api/notifications/${id}`, { method: "PATCH" }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
  async function openArticle(item: Item) {
    setError("");
    try {
      await articleRequest<ArticleAccess>(`/api/articles/${item.articleId}/access`);
      if (!(await canLeave())) return;
      if (!item.readAt) read.mutate(item.id);
      setOpen(false);
      router.push(`/articles/${item.articleId}`);
    } catch {
      setError("This article is no longer available to you.");
      void query.refetch();
    }
  }
  const unread = query.data?.unread ?? 0;
  const items = query.data?.items ?? [];
  const failure = error || (query.error ?? read.error)?.message;
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void query.refetch();
      }}
    >
      <PopoverTrigger
        render={<Button variant="subtle" size="icon" className="relative" />}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <BellIcon aria-hidden="true" className="size-4" />
        {unread ? (
          <span className="bg-signal text-void text-micro ring-carbon absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-medium tabular-nums ring-2">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(380px,calc(100vw-24px))] p-0">
        <PopoverHeader className="border-graphite-soft flex-row items-center justify-between border-b px-4 py-3">
          <PopoverTitle>Notifications</PopoverTitle>
          {unread ? <span className="text-caption text-fog">{unread} unread</span> : null}
        </PopoverHeader>
        <div className="max-h-[min(420px,60dvh)] overflow-y-auto p-1.5" aria-live="polite">
          {items.map((item) => {
            const available = Boolean(item.title);
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg",
                    available ? "bg-signal/12 text-signal" : "bg-graphite text-fog",
                  )}
                >
                  {available ? (
                    <FileTextIcon className="size-4" strokeWidth={1.8} />
                  ) : (
                    <UserRoundXIcon className="size-4" strokeWidth={1.8} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "text-ui block truncate",
                      available ? "text-bone font-medium" : "text-fog",
                    )}
                  >
                    {item.title ?? "Article unavailable"}
                  </span>
                  <span className="text-caption text-fog mt-0.5 block">
                    {describe(item)} ·{" "}
                    <time dateTime={item.createdAt}>{formatRelativeTime(item.createdAt)}</time>
                  </span>
                </span>
                {!item.readAt ? (
                  <span
                    aria-label="Unread"
                    className="bg-signal mt-2 size-2 shrink-0 rounded-full"
                  />
                ) : null}
              </>
            );
            const rowClass =
              "flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors duration-(--duration-fast) motion-reduce:transition-none";
            return available ? (
              <button
                key={item.id}
                type="button"
                onClick={() => void openArticle(item)}
                className={cn(
                  rowClass,
                  "focus-visible:ring-signal/50 cursor-pointer outline-none hover:bg-white/5 focus-visible:ring-2",
                )}
              >
                {content}
              </button>
            ) : (
              <div key={item.id} className={cn(rowClass, "items-center")}>
                {content}
                {!item.readAt ? (
                  <Button
                    variant="subtle"
                    size="xs"
                    disabled={read.isPending}
                    onClick={() => read.mutate(item.id)}
                  >
                    Dismiss
                  </Button>
                ) : null}
              </div>
            );
          })}
          {query.isPending ? (
            <p className="text-ui text-fog px-3 py-8 text-center">Loading notifications…</p>
          ) : items.length === 0 && !query.error ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <BellIcon aria-hidden="true" className="text-smoke size-6" strokeWidth={1.6} />
              <p className="text-ui text-bone mt-3">You’re all caught up</p>
              <p className="text-caption text-fog mt-1">
                Articles people share with you will show up here.
              </p>
            </div>
          ) : null}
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
              {query.data.page} of {query.data.pageCount}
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
