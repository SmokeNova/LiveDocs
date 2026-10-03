"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, ArrowDownUpIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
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
import { MAX_ARTICLES } from "@/modules/articles/constants";
import type { ArticleList, ArticleListItem, ArticleListOptions } from "@/modules/articles/types";
import { ArticlesFilters } from "./articles-filters";
import { ArticlesTable } from "./articles-table";

export function ArticlesPage({
  initial,
  initialOptions,
}: {
  initial: ArticleList;
  initialOptions: ArticleListOptions;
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
  const query = useQuery({
    queryKey: ["articles", options],
    queryFn: ({ signal }) => fetchArticles(options, signal),
    initialData: JSON.stringify(options) === JSON.stringify(initialOptions) ? initial : undefined,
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
    mutationFn: (id: string) => articleRequest<void>(`/api/articles/${id}`, { method: "DELETE" }),
    onSuccess: async (_result, id) => {
      client.removeQueries({ queryKey: ["article", id], exact: true });
      setTarget(null);
      notify("Article deleted");
      await client.invalidateQueries({ queryKey: ["articles"] });
    },
  });
  const data = query.data;
  const ownedTotal = data?.ownedTotal ?? initial.ownedTotal;
  const error = create.error ?? query.error;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-paper font-medium">Articles</h1>
          <p className="text-ui text-fog mt-2">
            {ownedTotal} private {ownedTotal === 1 ? "article" : "articles"} ·{" "}
            {ownedTotal >= MAX_ARTICLES ? "Article limit reached" : "Your writing workspace"}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          disabled={create.isPending || ownedTotal >= MAX_ARTICLES}
          onClick={() => create.mutate()}
        >
          <PlusIcon aria-hidden="true" />
          {create.isPending ? "Creating…" : "New Article"}
        </Button>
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
          className="border-danger/30 text-ui text-danger mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
        >
          <span>{error.message}</span>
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
          {query.isFetching
            ? "Loading articles…"
            : options.scope === "shared"
              ? "Shared articles will appear here when sharing is available."
              : "Private to your account"}
        </p>
        <Button
          variant="subtle"
          size="sm"
          aria-label="Reverse sort direction"
          onClick={() =>
            change({ direction: options.direction === "asc" ? "desc" : "asc", q: search.trim() })
          }
        >
          <ArrowDownUpIcon aria-hidden="true" />
          {options.direction === "asc" ? "Ascending" : "Descending"}
        </Button>
      </div>
      {data ? (
        <ArticlesTable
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
      ) : (
        <div
          aria-label="Loading articles"
          aria-busy="true"
          className="bg-carbon h-72 animate-pulse rounded-xl motion-reduce:animate-none"
        />
      )}
      {data ? (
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
              disabled={data.page <= 1 || query.isFetching}
              onClick={() => change({ page: data.page - 1 })}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
            <span className="text-caption text-fog px-2 tabular-nums">
              Page {data.page} of {data.pageCount}
            </span>
            <Button
              variant="outline"
              aria-label="Next page"
              disabled={data.page >= data.pageCount || query.isFetching}
              onClick={() => change({ page: data.page + 1 })}
            >
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </div>
        </nav>
      ) : null}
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
              onClick={() => target && remove.mutate(target.id)}
            >
              {remove.isPending ? "Deleting…" : "Delete article"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
