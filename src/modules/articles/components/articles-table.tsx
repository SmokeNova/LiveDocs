"use client";

import { ArrowDownIcon, FileTextIcon } from "lucide-react";

import { EmptyState } from "@/common-components/feedback/empty-state";
import { Kbd } from "@/common-components/ui/kbd";
import { Surface } from "@/common-components/ui/surface";
import { cn } from "@/lib/utils";

import { ArticleRow } from "./article-row";
import type { ArticleListItem, ArticleSort } from "../types";

type ArticlesTableProps = {
  articles: ArticleListItem[];
  totalCount: number;
  referenceTime: number;
  sort: ArticleSort;
  direction: "asc" | "desc";
  onSortChange: (sort: ArticleSort) => void;
  onDelete: (article: ArticleListItem) => void;
};

function SortableHeader({
  label,
  active,
  direction,
  onClick,
  className,
}: {
  label: string;
  active: boolean;
  direction: "ascending" | "descending";
  onClick: () => void;
  className?: string;
}) {
  return (
    <th
      scope="col"
      aria-sort={active ? direction : undefined}
      className={cn("group/sort p-0 text-left", className)}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={`Sort by ${label}`}
        className={cn(
          "text-caption flex h-12 w-full cursor-pointer items-center gap-2 px-5",
          "font-medium transition-[background-color,color] duration-(--duration-fast)",
          "hover:bg-white/3 motion-reduce:transition-none",
          active ? "text-bone" : "text-fog hover:text-mist",
        )}
      >
        {label}
        <ArrowDownIcon
          aria-hidden="true"
          className={cn(
            "size-3.5 transition-opacity duration-(--duration-fast) motion-reduce:transition-none",
            active
              ? "text-signal-bright opacity-100"
              : "opacity-0 group-focus-within/sort:opacity-60 group-hover/sort:opacity-60",
            direction === "ascending" && "rotate-180",
          )}
        />
      </button>
    </th>
  );
}

function ArticlesTable({
  articles,
  totalCount,
  referenceTime,
  sort,
  direction,
  onSortChange,
  onDelete,
}: ArticlesTableProps) {
  const countLabel =
    articles.length === totalCount
      ? `${totalCount} ${totalCount === 1 ? "article" : "articles"}`
      : `${articles.length} of ${totalCount} articles`;

  return (
    <Surface className="overflow-hidden">
      <div role="region" aria-label="Articles table" className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse">
          <caption className="sr-only">Articles in the current filter</caption>
          <thead className="border-graphite border-b bg-white/2">
            <tr>
              <SortableHeader
                label="Article"
                active={sort === "title"}
                direction={direction === "asc" ? "ascending" : "descending"}
                onClick={() => onSortChange("title")}
              />
              <th
                scope="col"
                className="text-caption text-fog hidden w-36 px-5 text-left align-middle font-medium md:table-cell"
              >
                People
              </th>
              <th
                scope="col"
                className="text-caption text-fog hidden w-28 px-5 text-left align-middle font-medium sm:table-cell"
              >
                Access
              </th>
              <SortableHeader
                label="Updated"
                className="hidden w-36 lg:table-cell"
                active={sort === "updated"}
                direction={direction === "asc" ? "ascending" : "descending"}
                onClick={() => onSortChange("updated")}
              />
              <th scope="col" className="relative w-16">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>

          {articles.length > 0 ? (
            <>
              <tbody>
                {articles.map((article) => (
                  <ArticleRow
                    key={article.id}
                    article={article}
                    referenceTime={referenceTime}
                    onDelete={onDelete}
                  />
                ))}
              </tbody>
            </>
          ) : null}
        </table>
      </div>

      {articles.length > 0 ? (
        <div className="border-graphite-soft text-caption text-ash flex items-center justify-between gap-4 border-t px-5 py-3">
          <span className="tabular-nums" aria-live="polite">
            {countLabel}
          </span>
          <span className="hidden items-center gap-2 sm:flex">
            Jump to any article <Kbd>Ctrl / ⌘ K</Kbd>
          </span>
        </div>
      ) : null}

      {articles.length === 0 ? (
        <EmptyState
          icon={FileTextIcon}
          title="No articles found"
          description="Try a different search, or create a new article to start writing."
        />
      ) : null}
    </Surface>
  );
}

export { ArticlesTable };
