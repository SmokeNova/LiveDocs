"use client";

import { FileTextIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/common-components/ui/badge";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AvatarStack } from "@/modules/collaboration/components/avatar-stack";
import { LiveBadge } from "@/modules/collaboration/components/live-badge";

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
    <tr
      className={cn(
        "border-graphite-soft group border-b last:border-b-0",
        "transition-colors duration-(--duration-fast) motion-reduce:transition-none",
        "focus-within:bg-signal/[0.045] hover:bg-white/[0.025]",
      )}
    >
      <td className="min-w-0 py-4 pr-0 pl-5 align-middle sm:pr-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "text-fog grid size-10 shrink-0 place-items-center rounded-lg bg-white/4",
            )}
          >
            <FileTextIcon className="size-4" strokeWidth={1.7} />
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex min-w-0 items-center gap-2">
              <Link
                href={href}
                className={cn(
                  "text-body-sm text-bone truncate font-medium",
                  "max-sm:line-clamp-2 max-sm:leading-snug max-sm:whitespace-normal",
                  "hover:text-paper hover:underline hover:underline-offset-2",
                )}
              >
                {article.title}
              </Link>
              {article.livePresence ? <LiveBadge colorIndex={article.livePresence} /> : null}
            </span>
            <span className="text-caption text-ash mt-1 block truncate">{article.snippet}</span>
            <span className="text-meta text-fog mt-1 block sm:hidden">
              {article.role} · {formatRelativeTime(article.updatedAt, FIXTURE_NOW)}
            </span>
          </span>
        </div>
      </td>

      <td className="hidden px-5 py-4 align-middle md:table-cell">
        {article.collaborators.length > 0 ? (
          <AvatarStack people={article.collaborators} max={3} size="sm" className="relative z-1" />
        ) : (
          <span className="text-meta text-ash" aria-label="No collaborators">
            —
          </span>
        )}
      </td>

      <td className="hidden px-5 py-4 align-middle sm:table-cell">
        <Badge shape="pill" variant="neutral">
          {article.role}
        </Badge>
      </td>

      <td className="text-caption text-fog hidden px-5 py-4 align-middle tabular-nums lg:table-cell">
        <time dateTime={article.updatedAt}>
          {formatRelativeTime(article.updatedAt, FIXTURE_NOW)}
        </time>
      </td>

      <td className="px-3 py-4 text-right align-middle">
        <ArticleRowActions
          title={article.title}
          onOpen={() => router.push(href)}
          onShare={() => onShare(article)}
          onDelete={() => onDelete(article)}
        />
      </td>
    </tr>
  );
}

export { ArticleRow };
