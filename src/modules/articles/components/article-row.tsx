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
        "border-graphite-soft group border-b",
        "transition-colors duration-(--duration-instant)",
        "focus-within:bg-signal/[0.045] hover:bg-white/[0.025]",
      )}
    >
      <td className="min-w-0 px-4 py-3 align-middle">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-lg",
              article.mine
                ? "bg-signal/10 text-signal-bright shadow-[inset_0_0_0_1px_--alpha(var(--color-signal)/24%)]"
                : "text-ash bg-white/3 shadow-[inset_0_0_0_1px_var(--color-graphite)]",
            )}
          >
            <FileTextIcon className="size-3.5" strokeWidth={1.7} />
          </span>

          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-2">
              <Link
                href={href}
                className={cn(
                  "text-ui text-bone truncate font-medium",
                  "hover:text-paper hover:underline hover:underline-offset-2",
                )}
              >
                {article.title}
              </Link>
              {article.livePresence ? <LiveBadge colorIndex={article.livePresence} /> : null}
            </span>
            <span className="text-meta text-ash mt-0.5 block truncate">{article.snippet}</span>
          </span>
        </div>
      </td>

      <td className="px-4 py-3 align-middle">
        {article.collaborators.length > 0 ? (
          <AvatarStack people={article.collaborators} max={3} size="sm" className="relative z-1" />
        ) : (
          <span className="text-meta text-smoke" aria-label="No collaborators">
            —
          </span>
        )}
      </td>

      <td className="px-4 py-3 align-middle">
        <Badge
          shape="pill"
          variant={
            article.role === "Owner" ? "accent" : article.role === "Editor" ? "strong" : "neutral"
          }
        >
          {article.role}
        </Badge>
      </td>

      <td className="text-meta text-fog px-4 py-3 align-middle tabular-nums">
        <time dateTime={article.updatedAt}>
          {formatRelativeTime(article.updatedAt, FIXTURE_NOW)}
        </time>
      </td>

      <td className="px-3 py-3 text-right align-middle">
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
