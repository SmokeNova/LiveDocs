"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, ChevronLeftIcon, ChevronRightIcon, CloudAlertIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { Skeleton } from "@/common-components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { UsageMeter } from "@/common-components/feedback/usage-meter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/common-components/ui/dialog";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import {
  articleRequest,
  createArticle,
  fetchArticles,
} from "@/modules/articles/data/articles-client";
import { articleListSchema } from "@/modules/articles/schemas";
import { ARTICLE_LIMIT_HINT, MAX_ARTICLES } from "@/modules/articles/constants";
import type { ArticleList, ArticleListItem, ArticleListOptions } from "@/modules/articles/types";
import { ArticlesFilters } from "./articles-filters";
import { ArticlesTable } from "./articles-table";

export function ArticlesPage({
  initial,
  initialOptions,
  loading = false,
}: {
  initial: ArticleList;
  initialOptions: ArticleListOptions;
  loading?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { notify } = useWorkspaceChrome();
  const client = useQueryClient();
  const paramsKey = params.toString();
  const options = React.useMemo(() => {
    const parsed = articleListSchema.safeParse(Object.fromEntries(new URLSearchParams(paramsKey)));
    return parsed.success ? parsed.data : initialOptions;
  }, [paramsKey, initialOptions]);
  const [searchState, setSearchState] = React.useState({ source: options.q, value: options.q });
  const search = searchState.source === options.q ? searchState.value : options.q;
  if (searchState.source !== options.q) setSearchState({ source: options.q, value: options.q });
  const setSearch = (value: string) => setSearchState({ source: options.q, value });
  const [target, setTarget] = React.useState<ArticleListItem | null>(null);
  const serverCopy =
    !loading && JSON.stringify(options) === JSON.stringify(initialOptions) ? initial : undefined;
  // The query cache outlives this page (it's shared with the editor), and `initialData` never
  // replaces cached data. Whichever copy is newer wins: usually the list the server just rendered,
  // but a Back navigation can reuse an older render. Dating it by `asOf` lets an old one refetch.
  React.useState(() => {
    if (!serverCopy) return;
    const key = ["articles", initialOptions];
    const renderedAt = Date.parse(serverCopy.asOf);
    if ((client.getQueryState(key)?.dataUpdatedAt ?? 0) < renderedAt)
      client.setQueryData(key, serverCopy, { updatedAt: renderedAt });
  });
  const query = useQuery({
    // Route fallbacks must never seed the real list cache with empty placeholder data.
    queryKey: loading ? ["articles-loading"] : ["articles", options],
    enabled: !loading,
    queryFn: ({ signal }) => fetchArticles(options, signal),
    placeholderData: keepPreviousData,
  });
  const change = React.useCallback(
    (values: Partial<ArticleListOptions>) => {
      const next = { ...options, page: 1, ...values };
      const nextParams = new URLSearchParams(
        Object.entries(next).map(([key, value]) => [key, String(value)]),
      );
      window.history.pushState(null, "", `/articles?${nextParams}`);
    },
    [options],
  );
  React.useEffect(() => {
    if (search.trim() === options.q) return;
    const timer = setTimeout(() => change({ q: search.trim() }), 300);
    return () => clearTimeout(timer);
  }, [search, options.q, change]);
  const create = useMutation({
    mutationFn: createArticle,
    onSuccess: (article) => {
      void client.invalidateQueries({ queryKey: ["articles"] });
      router.push(`/articles/${article.id}`);
    },
  });
  const remove = useMutation({
    mutationFn: (item: ArticleListItem) =>
      articleRequest<void>(`/api/articles/${item.id}`, { method: "DELETE" }),
    onSuccess: async (_result, item) => {
      client.removeQueries({ queryKey: ["article", item.id], exact: true });
      // Take the row and its count out now, so the list and the limit don't trail the toast while
      // the list reloads.
      // Only an owner can delete, so their owned count drops in every cached list.
      client.setQueriesData<ArticleList>({ queryKey: ["articles"] }, (list) => {
        if (!list) return list;
        const listed = list.items.some((entry) => entry.id === item.id);
        return {
          ...list,
          items: listed ? list.items.filter((entry) => entry.id !== item.id) : list.items,
          total: listed ? Math.max(0, list.total - 1) : list.total,
          ownedTotal: Math.max(0, list.ownedTotal - 1),
        };
      });
      setTarget(null);
      notify({
        title: "Article deleted",
        description: `“${item.title.trim() || "Untitled"}” and its images are gone for everyone.`,
      });
      await client.invalidateQueries({ queryKey: ["articles"] });
    },
  });
  const data = query.data ?? initial;
  const ownedTotal = data?.ownedTotal ?? initial.ownedTotal;
  const atLimit = !loading && ownedTotal >= MAX_ARTICLES;
  const limitHintId = React.useId();
  const error = create.error ?? query.error;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-heading-xl text-paper font-medium">Articles</h1>
          <p className="text-ui text-fog mt-2">Your writing workspace</p>
        </div>
        <div className="flex items-center gap-5">
          {loading ? (
            <Skeleton className="h-7 w-28" />
          ) : (
            <UsageMeter used={ownedTotal} max={MAX_ARTICLES} noun="articles" />
          )}
          <Tooltip disabled={!atLimit}>
            <TooltipTrigger
              render={
                <Button
                  variant="primary"
                  size="lg"
                  // Still focusable at the limit, so the tooltip can say why it's unavailable.
                  focusableWhenDisabled={atLimit}
                  disabled={loading || create.isPending || atLimit}
                  aria-describedby={atLimit ? limitHintId : undefined}
                  onClick={() => create.mutate()}
                />
              }
            >
              <PlusIcon aria-hidden="true" />
              {create.isPending ? "Creating…" : "New Article"}
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end" className="text-balance">
              {ARTICLE_LIMIT_HINT}
            </TooltipContent>
          </Tooltip>
          {atLimit ? (
            <span id={limitHintId} className="sr-only">
              {ARTICLE_LIMIT_HINT}
            </span>
          ) : null}
        </div>
      </div>
      <ArticlesFilters
        scope={options.scope}
        onScopeChange={(scope) => change({ scope, q: search.trim() })}
        search={search}
        onSearchChange={setSearch}
        sort={options.sort}
        onSortChange={(sort) =>
          change({ sort, direction: sort === "title" ? "asc" : "desc", q: search.trim() })
        }
      />
      {error ? (
        <div
          role="alert"
          className="border-danger/24 bg-danger/6 text-ui text-mist mb-4 flex flex-wrap items-center gap-3 rounded-xl border p-4"
        >
          <CloudAlertIcon aria-hidden="true" className="text-danger size-4 shrink-0" />
          <span className="min-w-0 flex-1">{error.message}</span>
          <Button
            variant="outline"
            onClick={() => {
              create.reset();
              void query.refetch();
            }}
          >
            Try again
          </Button>
        </div>
      ) : null}
      <div className="mb-3 flex items-center justify-between gap-3">
        <p role="status" className="text-caption text-ash">
          {loading || query.isFetching
            ? "Loading articles…"
            : options.scope === "shared"
              ? "Articles shared with your account"
              : options.scope === "mine"
                ? "Articles you own"
                : "Your articles and shared access"}
        </p>
      </div>
      <ArticlesTable
        loading={loading || query.isFetching}
        referenceTime={Date.parse(data.asOf)}
        articles={data.items}
        totalCount={data.total}
        sort={options.sort}
        direction={options.direction}
        onSortChange={(sort) =>
          change({
            sort,
            direction:
              sort === options.sort
                ? options.direction === "asc"
                  ? "desc"
                  : "asc"
                : sort === "title"
                  ? "asc"
                  : "desc",
            q: search.trim(),
          })
        }
        onDelete={(article) => {
          remove.reset();
          setTarget(article);
        }}
      />
      <nav
        aria-label="Article pagination"
        className="mt-4 flex flex-wrap items-center justify-between gap-4"
      >
        <label className="text-caption text-fog flex items-center gap-2">
          Per page
          <select
            aria-label="Articles per page"
            className="bg-carbon border-graphite text-ui h-10 rounded-lg border px-3"
            value={options.pageSize}
            onChange={(event) => change({ pageSize: Number(event.target.value) as 10 | 25 | 50 })}
          >
            {[10, 25, 50].map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            aria-label="Previous page"
            disabled={loading || data.page <= 1 || query.isFetching}
            onClick={() => change({ page: data.page - 1 })}
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <div className="text-caption text-fog px-2 tabular-nums">
            {loading || query.isFetching ? (
              <Skeleton className="h-4 w-20" />
            ) : (
              <>
                Page {data.page} of {data.pageCount}
              </>
            )}
          </div>
          <Button
            variant="outline"
            aria-label="Next page"
            disabled={loading || data.page >= data.pageCount || query.isFetching}
            onClick={() => change({ page: data.page + 1 })}
          >
            <ChevronRightIcon aria-hidden="true" />
          </Button>
        </div>
      </nav>
      <Dialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setTarget(null);
        }}
      >
        <DialogContent showCloseButton={!remove.isPending}>
          <DialogTitle>Delete this article?</DialogTitle>
          <DialogDescription className="mt-3 break-words">
            “{target?.title}” and its content will be permanently deleted.
          </DialogDescription>
          {remove.error ? (
            <p role="alert" className="text-ui text-danger mt-4">
              {remove.error.message}
            </p>
          ) : null}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" disabled={remove.isPending} onClick={() => setTarget(null)}>
              Keep article
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => target && remove.mutate(target)}
            >
              {remove.isPending ? "Deleting…" : "Delete article"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
