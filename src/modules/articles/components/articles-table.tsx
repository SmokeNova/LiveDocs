"use client";

import { ChevronDownIcon, FileTextIcon } from "lucide-react";

import { EmptyState } from "@/common-components/feedback/empty-state";
import { Kbd } from "@/common-components/ui/kbd";
import { SectionLabel } from "@/common-components/ui/section-label";
import { Surface } from "@/common-components/ui/surface";
import { cn } from "@/lib/utils";

import { ARTICLE_GRID } from "./articles-table-layout";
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
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "text-label inline-flex cursor-pointer items-center gap-1.5 justify-self-start",
        "font-medium tracking-[0.06em] uppercase transition-colors duration-(--duration-fast)",
        active ? "text-mist" : "text-ash hover:text-mist",
      )}
    >
      {label}
      {active ? (
        <ChevronDownIcon aria-hidden="true" className="text-violet-bright size-2.5" />
      ) : null}
    </button>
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
      <div className={cn(ARTICLE_GRID, "border-graphite h-[38px] border-b bg-white/2 px-3.5")}>
        <SortableHeader
          label="Article"
          active={sort === "title"}
          onClick={() => onSortChange("title")}
        />
        <SectionLabel>People</SectionLabel>
        <SectionLabel>Access</SectionLabel>
        <SortableHeader
          label="Updated"
          active={sort === "updated"}
          onClick={() => onSortChange("updated")}
        />
        <span />
      </div>

      {articles.length > 0 ? (
        <>
          {articles.map((article) => (
            <ArticleRow key={article.id} article={article} onShare={onShare} onDelete={onDelete} />
          ))}

          <div className="flex h-9 items-center justify-between bg-white/[0.015] px-3.5">
            <span className="text-label text-ash tabular-nums">{countLabel}</span>
            <span className="text-label text-ash flex items-center gap-1.5">
              Jump to any article with
              <Kbd className="text-[10px]">⌘&nbsp;K</Kbd>
            </span>
          </div>
        </>
      ) : (
        <EmptyState
          icon={FileTextIcon}
          title="No articles found"
          description="Try a different search, or create a new article to start writing."
        />
      )}
    </Surface>
  );
}

export { ArticlesTable };
