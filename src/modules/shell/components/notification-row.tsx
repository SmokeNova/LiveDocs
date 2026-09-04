import Link from "next/link";

import { PresenceAvatar } from "@/modules/collaboration/components/presence-avatar";
import { FIXTURE_NOW } from "@/modules/articles/data/articles";
import { formatRelativeTimeShort } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { NotificationKind, WorkspaceNotification } from "../types";

/** Each kind carries a glyph as well as a colour — never colour alone. */
const KIND_BADGE: Record<NotificationKind, { glyph: string; className: string; label: string }> = {
  mention: {
    glyph: "@",
    label: "Mention",
    className:
      "bg-violet/92 text-paper shadow-[0_0_0_2px_var(--color-obsidian),0_0_10px_-2px_--alpha(var(--color-violet)/95%)]",
  },
  comment: {
    glyph: "”",
    label: "Comment",
    className: "bg-graphite-strong text-mist shadow-[0_0_0_2px_var(--color-obsidian)]",
  },
  invite: {
    glyph: "+",
    label: "Invite",
    className:
      "bg-info/90 text-void shadow-[0_0_0_2px_var(--color-obsidian),0_0_10px_-2px_--alpha(var(--color-info)/90%)]",
  },
  resolved: {
    glyph: "✓",
    label: "Resolved thread",
    className:
      "bg-success/90 text-void shadow-[0_0_0_2px_var(--color-obsidian),0_0_10px_-2px_--alpha(var(--color-success)/90%)]",
  },
};

function NotificationRow({ notification }: { notification: WorkspaceNotification }) {
  const badge = KIND_BADGE[notification.kind];

  return (
    <Link
      href={`/articles/${notification.articleId}`}
      className={cn(
        "border-graphite-soft grid grid-cols-[32px_minmax(0,1fr)_46px] items-start gap-x-3",
        "border-b px-3.5 py-3 transition-colors duration-(--duration-instant)",
        "hover:bg-white/[0.045]",
        notification.read
          ? "bg-transparent"
          : "bg-violet/5 shadow-[inset_2px_0_0_0_var(--color-violet)]",
      )}
    >
      <span className="relative size-8">
        <PresenceAvatar person={notification.actor} surface="obsidian" size="lg" />
        <span
          className={cn(
            "text-micro absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full",
            "leading-none font-medium",
            badge.className,
          )}
        >
          <span aria-hidden="true">{badge.glyph}</span>
          <span className="sr-only">{badge.label}</span>
        </span>
      </span>

      <span className="min-w-0">
        <span className="text-caption text-fog block">
          <span className={cn("font-medium", notification.read ? "text-fog" : "text-bone")}>
            {notification.actor.name}
          </span>
          {notification.action}
          <span className="text-violet-bright">{notification.articleTitle}</span>
        </span>
        {notification.quote ? (
          <span
            className={cn(
              "text-meta text-fog border-violet/38 mt-[7px] block truncate border-l-2 pl-2",
            )}
          >
            {notification.quote}
          </span>
        ) : null}
      </span>

      <span className="flex flex-col items-end gap-[7px] pt-px">
        <span className="text-label text-ash tabular-nums">
          {formatRelativeTimeShort(notification.createdAt, FIXTURE_NOW)}
        </span>
        {notification.read ? null : (
          <span
            aria-hidden="true"
            className={cn(
              "from-violet-glint to-violet-sink size-1.5 rounded-full bg-linear-to-b",
              "shadow-[0_0_9px_0_--alpha(var(--color-violet)/95%)]",
            )}
          />
        )}
      </span>
    </Link>
  );
}

export { NotificationRow };
