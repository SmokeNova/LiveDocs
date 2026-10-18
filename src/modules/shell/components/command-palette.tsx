"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileTextIcon, SearchIcon, PlusIcon, SettingsIcon, XIcon } from "lucide-react";

import { Dialog, DialogOverlay, DialogPortal } from "@/common-components/ui/dialog";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Kbd } from "@/common-components/ui/kbd";
import { Skeleton } from "@/common-components/ui/skeleton";
import { createArticle, fetchArticles } from "@/modules/articles/data/articles-client";
import { ARTICLE_LIMIT_HINT, MAX_ARTICLES } from "@/modules/articles/constants";
import type { ArticleList } from "@/modules/articles/types";
import { cn } from "@/lib/utils";

import type { CommandItemKind } from "../types";
import { useWorkspaceChrome } from "../state/workspace-chrome";
import { sessionEnded } from "../utils/session-ended";

type CommandRow = {
  id: string;
  label: string;
  kind: CommandItemKind;
  run: () => void;
  /** Shown under the label when the command can't run right now, and why. */
  unavailable?: string;
};

const SKELETON_TITLE_WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-1/3"] as const;

/** Holds an article row's place, at the same height, while results load. */
function CommandRowSkeleton({ titleWidth }: { titleWidth: string }) {
  return (
    <div aria-hidden="true" className="flex min-h-12 items-center gap-3 px-3 py-2.5">
      <Skeleton className="size-8 shrink-0 rounded-lg" />
      <span className="min-w-0 flex-1">
        <Skeleton className={cn("h-3.5", titleWidth)} />
      </span>
      <Skeleton className="hidden h-3 w-10 sm:block" />
    </div>
  );
}

/**
 * ⌘K palette. Articles first, then actions — the same ordering the real
 * `cmdk` implementation will use once search is served from Postgres FTS.
 */
function CommandPalette() {
  const client = useQueryClient();
  const { paletteOpen, setPaletteOpen, notify, navigate } = useWorkspaceChrome();
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const listId = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const options = {
    scope: "all" as const,
    q: debouncedQuery.trim().slice(0, 200),
    sort: "updated" as const,
    direction: "desc" as const,
    page: 1,
    pageSize: 10 as const,
  };
  const articleQuery = useQuery({
    queryKey: ["articles", options],
    queryFn: ({ signal }) => fetchArticles(options, signal),
    enabled: paletteOpen,
  });
  // Typing counts as searching straight away, so stale results never sit under a new query.
  const searching =
    articleQuery.isPending || query.trim().slice(0, 200) !== debouncedQuery.trim().slice(0, 200);
  const create = useMutation({
    mutationFn: createArticle,
    onSuccess: (article) => {
      void client.invalidateQueries({ queryKey: ["articles"] });
      void navigate(`/articles/${article.id}`);
    },
    onError: (error) =>
      sessionEnded(error) ||
      notify({ title: "Couldn’t create an article", description: error.message, tone: "danger" }),
  });

  const close = React.useCallback(() => {
    setPaletteOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, [setPaletteOpen]);

  const rows = React.useMemo<CommandRow[]>(() => {
    const needle = query.trim().toLowerCase();

    const found = searching ? [] : (articleQuery.data?.items ?? []);
    const articles: CommandRow[] = found.slice(0, 6).map((article) => ({
      id: `article-${article.id}`,
      label: article.title,
      kind: "Article",
      run: () => {
        close();
        void navigate(`/articles/${article.id}`);
      },
    }));

    // While a search loads, the newest list already cached still knows how many articles you own.
    const known =
      articleQuery.data ??
      client
        .getQueriesData<ArticleList>({ queryKey: ["articles"] })
        .map(([, list]) => list)
        .filter((list) => list !== undefined)
        .sort((a, b) => Date.parse(b.asOf) - Date.parse(a.asOf))[0];
    const full = (known?.ownedTotal ?? 0) >= MAX_ARTICLES;
    const actions = [
      {
        id: "action-new",
        label: "New article",
        kind: "Action" as const,
        unavailable: full ? ARTICLE_LIMIT_HINT : undefined,
        run: () => {
          if (full) return;
          close();
          if (!create.isPending) create.mutate();
        },
      },
      {
        id: "action-settings",
        label: "Open settings",
        kind: "Action" as const,
        run: () => {
          close();
          void navigate("/settings");
        },
      },
    ].filter(
      (action) => !needle || action.label.toLowerCase().includes(needle),
    ) satisfies CommandRow[];

    return [...articles, ...actions];
  }, [close, query, searching, articleQuery.data, navigate, create, client]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!rows.length) return;
    let next = activeIndex;
    if (event.key === "ArrowDown") next = (activeIndex + 1) % rows.length;
    else if (event.key === "ArrowUp") next = (activeIndex - 1 + rows.length) % rows.length;
    else if (event.key === "Enter") {
      event.preventDefault();
      rows[activeIndex]?.run();
      return;
    } else return;
    event.preventDefault();
    setActiveIndex(next);
    // By id, not child index: skeleton rows can sit ahead of the options.
    listRef.current
      ?.querySelector(`[id="${listId}-${next}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }

  return (
    <Dialog
      open={paletteOpen}
      onOpenChange={(open) => {
        if (open) setPaletteOpen(true);
        else close();
      }}
    >
      <DialogPortal>
        <DialogOverlay className="bg-void/75 motion-reduce:animate-none" />
        <DialogPrimitive.Popup
          aria-label="Search articles and commands"
          finalFocus={() =>
            document.querySelector<HTMLButtonElement>("[data-global-search-trigger]") ?? true
          }
          className={cn(
            "fixed top-[min(16vh,160px)] left-1/2 z-50 flex w-[640px] max-w-[calc(100vw-32px)] -translate-x-1/2 flex-col gap-3 bg-transparent outline-none",
            "data-open:animate-in data-open:fade-in-0 duration-(--duration-fast) ease-(--ease-out)",
            "data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none",
          )}
        >
          <div className="bg-obsidian border-signal/45 shadow-search focus-within:border-signal/75 focus-within:shadow-search-focus flex h-16 shrink-0 items-center gap-3 rounded-2xl border pr-3 pl-5 transition-[box-shadow,border-color] duration-(--duration-base) motion-reduce:transition-none">
            <SearchIcon aria-hidden="true" className="text-signal-bright size-5 shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search articles and commands…"
              spellCheck={false}
              autoComplete="off"
              aria-label="Search articles and commands"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={true}
              aria-controls={listId}
              aria-activedescendant={rows.length ? `${listId}-${activeIndex}` : undefined}
              className="text-body text-bone placeholder:text-ash min-w-0 flex-1 bg-transparent outline-none focus-visible:shadow-none"
            />
            <button
              type="button"
              onClick={close}
              aria-label="Close search"
              className="text-fog hover:text-paper grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg transition-colors duration-(--duration-fast) hover:bg-white/5 motion-reduce:transition-none"
            >
              <XIcon aria-hidden="true" className="size-4" />
            </button>
          </div>

          <div className="bg-obsidian bg-menu-sheen shadow-palette overflow-hidden rounded-2xl">
            <p role="status" className="sr-only">
              {searching ? "Searching articles…" : ""}
            </p>
            {articleQuery.error && !searching ? (
              <p role="alert" className="text-caption text-danger px-5 pt-3">
                {articleQuery.error.message}
              </p>
            ) : null}
            <div
              id={listId}
              ref={listRef}
              role="listbox"
              aria-label="Search results"
              aria-busy={searching}
              className="max-h-[min(400px,50dvh)] overflow-y-auto p-2"
            >
              {searching
                ? SKELETON_TITLE_WIDTHS.map((width) => (
                    <CommandRowSkeleton key={width} titleWidth={width} />
                  ))
                : null}
              {rows.length > 0 ? (
                rows.map((row, index) => {
                  const Icon =
                    row.kind === "Article"
                      ? FileTextIcon
                      : row.id === "action-new"
                        ? PlusIcon
                        : SettingsIcon;
                  return (
                    <button
                      key={row.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      aria-disabled={row.unavailable ? true : undefined}
                      tabIndex={-1}
                      type="button"
                      onClick={row.run}
                      onMouseMove={() => setActiveIndex(index)}
                      className={cn(
                        "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left",
                        "aria-disabled:cursor-not-allowed",
                        "transition-colors duration-(--duration-fast) motion-reduce:transition-none",
                        "hover:bg-white/5 focus-visible:bg-white/5",
                        index === activeIndex && "bg-white/6",
                      )}
                    >
                      <span
                        className={cn(
                          "text-fog grid size-8 shrink-0 place-items-center rounded-lg bg-white/4",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "text-ui block truncate",
                            row.unavailable ? "text-ash" : "text-bone",
                          )}
                        >
                          {row.label}
                        </span>
                        {row.unavailable ? (
                          <span className="text-meta text-ash block text-pretty">
                            {row.unavailable}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-meta text-ash hidden sm:block">{row.kind}</span>
                    </button>
                  );
                })
              ) : searching ? null : (
                <p role="status" className="text-ui text-fog p-8 text-center">
                  No results. Try another article title or command.
                </p>
              )}
            </div>
            <div className="border-graphite-soft text-meta text-ash flex items-center justify-between gap-4 border-t px-5 py-3">
              <span className="flex items-center gap-2">
                <Kbd>↑ ↓</Kbd> Navigate <Kbd>↵</Kbd> Open
              </span>
              <span className="hidden items-center gap-2 sm:flex">
                <Kbd>esc</Kbd> Close
              </span>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

export { CommandPalette };
