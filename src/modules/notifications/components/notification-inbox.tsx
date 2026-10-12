"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { BellIcon, CheckIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/common-components/ui/popover";
import { Button } from "@/common-components/ui/button";
import { articleRequest } from "@/modules/articles/data/articles-client";
import type { NotificationList } from "@/modules/notifications/types";
import type { ArticleAccess } from "@/modules/sharing/types";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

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
  const claim = useMutation({
    mutationFn: () =>
      articleRequest<{ claimed: number }>("/api/invitations/claim", { method: "POST" }),
    onSuccess: (result) => {
      if (result.claimed) {
        void client.invalidateQueries({ queryKey: ["articles"] });
        void client.invalidateQueries({ queryKey: ["notifications"] });
      }
    },
  });
  const claimInvitations = claim.mutate;
  useEffect(() => {
    claimInvitations();
  }, [claimInvitations]);
  const read = useMutation({
    mutationFn: (id: string) => articleRequest(`/api/notifications/${id}`, { method: "PATCH" }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
  async function openArticle(item: NotificationList["items"][number]) {
    setError("");
    try {
      await articleRequest<ArticleAccess>(`/api/articles/${item.articleId}/access`);
      if (!(await canLeave())) return;
      read.mutate(item.id);
      setOpen(false);
      router.push(`/articles/${item.articleId}`);
    } catch {
      setError("This article is no longer available. Refresh your notifications.");
      void query.refetch();
    }
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="subtle" size="icon" />}
        aria-label={`Notifications${query.data?.unread ? `, ${query.data.unread} unread` : ""}`}
      >
        <span className="relative">
          <BellIcon aria-hidden="true" className="size-4" />
          {query.data?.unread ? (
            <span className="bg-signal text-void text-micro absolute -top-2 -right-2 flex min-w-4 items-center justify-center rounded-full px-1 tabular-nums">
              {query.data.unread > 99 ? "99+" : query.data.unread}
            </span>
          ) : null}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-96">
        <PopoverHeader>
          <PopoverTitle>Notifications</PopoverTitle>
        </PopoverHeader>
        <div className="max-h-96 overflow-y-auto p-4" aria-live="polite">
          {query.data?.items.map((item) => (
            <div
              key={item.id}
              className="border-graphite-soft flex gap-2 border-b py-3 first:pt-0 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-ui text-bone break-words">
                  {item.title ?? "Article unavailable"}
                </p>
                <p className="text-caption text-fog mt-1">
                  {item.title
                    ? `${item.kind === "role_changed" ? "Access changed" : "Shared with you"} · ${item.role}`
                    : "Your access has ended."}
                </p>
                {item.title ? (
                  <Button variant="link" size="sm" onClick={() => void openArticle(item)}>
                    Open article
                  </Button>
                ) : null}
              </div>
              {!item.readAt ? (
                <Button
                  variant="subtle"
                  size="icon-sm"
                  aria-label={`Mark notification read for ${item.title ?? "unavailable article"}`}
                  disabled={read.isPending}
                  onClick={() => read.mutate(item.id)}
                >
                  <CheckIcon aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          ))}
          {query.isPending ? (
            <p className="text-ui text-fog">Loading notifications…</p>
          ) : query.data?.items.length === 0 ? (
            <p className="text-ui text-fog">Shared articles and access changes will appear here.</p>
          ) : null}
          {query.error || claim.error || read.error || error ? (
            <p role="alert" className="text-ui text-danger mt-3">
              {error || (query.error ?? claim.error ?? read.error)?.message}
            </p>
          ) : null}
          <div className="mt-3 flex justify-between gap-2">
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                claim.mutate();
                void query.refetch();
              }}
            >
              Refresh
            </Button>
            {query.data && query.data.pageCount > 1 ? (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((v) => v - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= query.data.pageCount}
                  onClick={() => setPage((v) => v + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
