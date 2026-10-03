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
  sort: ArticleSort;
  onSortChange: (sort: ArticleSort) => void;
  onShare: (article: ArticleListItem) => void;
  onDelete: (article: ArticleListItem) => void;
};

function SortableHeader({
  label,
  active,
  direction,
  onClick,
}: {
  label: string;
  active: boolean;
  direction: "ascending" | "descending";
  onClick: () => void;
}) {
  return (
    <th scope="col" aria-sort={active ? direction : undefined} className="group/sort p-0 text-left">
      <button
        type="button"
        onClick={onClick}
        aria-label={`Sort by ${label}`}
        className={cn(
          "text-caption flex h-12 w-full cursor-pointer items-center gap-1.5 px-4",
          "font-medium transition-[background-color,color] duration-(--duration-fast)",
          active ? "text-bone bg-signal/8" : "text-fog hover:text-mist hover:bg-white/3",
        )}
      >
        {label}
        <ArrowDownIcon
          aria-hidden="true"
          className={cn(
            "size-3 transition-opacity duration-(--duration-fast)",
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
  sort,
  onSortChange,
  onShare,
  onDelete,
}: ArticlesTableProps) {
  const countLabel =
    articles.length === totalCount
      ? `${totalCount} articles`
      : `${articles.length} of ${totalCount} articles`;

  return (
    <Surface className="overflow-hidden">
      <div
        role="region"
        aria-label="Articles table"
        tabIndex={0}
        className="overflow-x-auto outline-none"
      >
        <table className="w-full min-w-[720px] table-fixed border-collapse">
          <caption className="sr-only">Articles in the current filter</caption>
          <colgroup>
            <col />
            <col className="w-28" />
            <col className="w-26" />
            <col className="w-29" />
            <col className="w-13" />
          </colgroup>
          <thead className="bg-surface-wash border-graphite border-b bg-white/2">
            <tr>
              <SortableHeader
                label="Article"
                active={sort === "title"}
                direction="ascending"
                onClick={() => onSortChange("title")}
              />
              <th
                scope="col"
                className="text-caption text-fog px-4 text-left align-middle font-medium"
              >
                People
              </th>
              <th
                scope="col"
                className="text-caption text-fog px-4 text-left align-middle font-medium"
              >
                Access
              </th>
              <SortableHeader
                label="Updated"
                active={sort === "updated"}
                direction="descending"
                onClick={() => onSortChange("updated")}
              />
              <th scope="col" className="relative">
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
                    onShare={onShare}
                    onDelete={onDelete}
                  />
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5} className="bg-white/[0.015] px-4 py-2.5">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-label text-ash tabular-nums">{countLabel}</span>
                      <span className="text-label text-ash flex items-center gap-1.5">
                        Jump to any article with
                        <Kbd className="text-[10px]">⌘&nbsp;K</Kbd>
                      </span>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </>
          ) : null}
        </table>
      </div>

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
