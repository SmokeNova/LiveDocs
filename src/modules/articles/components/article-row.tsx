"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileTextIcon } from "lucide-react";

import { Badge } from "@/common-components/ui/badge";
import { AvatarStack } from "@/modules/collaboration/components/avatar-stack";
import { LiveBadge } from "@/modules/collaboration/components/live-badge";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import { ARTICLE_GRID } from "./articles-table-layout";
import { ArticleRowActions } from "./article-row-actions";
import { FIXTURE_NOW } from "../data/articles";
import type { ArticleListItem } from "../types";

type ArticleRowProps = {
  article: ArticleListItem;
  onShare: (article: ArticleListItem) => void;
  onDelete: (article: ArticleListItem) => void;
};

function ArticleRow({ article, onShare, onDelete }: ArticleRowProps) {
  const router = useRouter();
  const href = `/articles/${article.id}`;

  return (
    <div
      className={cn(
        ARTICLE_GRID,
        "border-graphite-soft group relative h-[58px] items-center border-b px-3.5",
        "transition-[background,box-shadow] duration-(--duration-instant)",
        "hover:bg-violet/[0.055] hover:shadow-[inset_2px_0_0_0_var(--color-violet)]",
        "focus-within:bg-violet/[0.055]",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-7.5 shrink-0 place-items-center rounded-lg",
            article.mine
              ? "bg-violet/10 text-violet-bright shadow-[inset_0_0_0_1px_--alpha(var(--color-violet)/28%)]"
              : "text-ash bg-white/3 shadow-[inset_0_0_0_1px_var(--color-graphite)]",
          )}
        >
          <FileTextIcon className="size-3.5" strokeWidth={1.7} />
        </span>

        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-[7px]">
            {/*
              The link stretches across the row so the whole thing is clickable
              while remaining a real anchor — Cmd-click and middle-click work.
            */}
            <Link
              href={href}
              className={cn(
                "text-ui text-bone truncate font-medium",
                "before:absolute before:inset-0 before:content-['']",
              )}
            >
              {article.title}
            </Link>
            {article.livePresence ? <LiveBadge colorIndex={article.livePresence} /> : null}
          </span>
          <span className="text-meta text-ash mt-[3px] block truncate">{article.snippet}</span>
        </span>
      </div>

      <div className="flex items-center">
        {article.collaborators.length > 0 ? (
          <AvatarStack people={article.collaborators} max={3} size="sm" className="relative z-1" />
        ) : (
          <span className="text-meta text-smoke" aria-label="No collaborators">
            —
          </span>
        )}
      </div>

      <Badge
        shape="pill"
        variant={
          article.role === "Owner" ? "violet" : article.role === "Editor" ? "strong" : "neutral"
        }
        className="justify-self-start"
      >
        {article.role}
      </Badge>

      <span className="text-meta text-fog tabular-nums">
        {formatRelativeTime(article.updatedAt, FIXTURE_NOW)}
      </span>

      <div className="relative z-1 justify-self-end opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100 focus-within:opacity-100">
        <ArticleRowActions
          title={article.title}
          onOpen={() => router.push(href)}
          onShare={() => onShare(article)}
          onDelete={() => onDelete(article)}
        />
      </div>
    </div>
  );
}

export { ArticleRow };
