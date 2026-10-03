import Link from "next/link";
import {
  AtSignIcon,
  MessageSquareIcon,
  UserPlusIcon,
  CheckIcon,
  type LucideIcon,
} from "lucide-react";

import { PresenceAvatar } from "@/modules/collaboration/components/presence-avatar";
import { FIXTURE_NOW } from "@/modules/articles/data/articles";
import { formatRelativeTimeShort } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { NotificationKind, WorkspaceNotification } from "../types";

/** Each kind carries an icon and accessible label as well as a color. */
const KIND_BADGE: Record<NotificationKind, { Icon: LucideIcon; className: string; label: string }> =
  {
    mention: {
      Icon: AtSignIcon,
      label: "Mention",
      className: "bg-signal/92 text-void shadow-[0_0_0_2px_var(--color-obsidian)]",
    },
    comment: {
      Icon: MessageSquareIcon,
      label: "Comment",
      className: "bg-graphite-strong text-mist shadow-[0_0_0_2px_var(--color-obsidian)]",
    },
    invite: {
      Icon: UserPlusIcon,
      label: "Invite",
      className: "bg-info/90 text-void shadow-[0_0_0_2px_var(--color-obsidian)]",
    },
    resolved: {
      Icon: CheckIcon,
      label: "Resolved thread",
      className: "bg-success/90 text-void shadow-[0_0_0_2px_var(--color-obsidian)]",
    },
  };

function NotificationRow({ notification }: { notification: WorkspaceNotification }) {
  const badge = KIND_BADGE[notification.kind];

  return (
    <Link
      href={`/articles/${notification.articleId}`}
      className={cn(
        "border-graphite-soft grid grid-cols-[32px_minmax(0,1fr)_32px] items-start gap-x-3",
        "border-b px-4 py-4 transition-colors duration-(--duration-fast) last:border-b-0 motion-reduce:transition-none",
        "hover:bg-white/[0.045]",
        notification.read ? "bg-transparent" : "bg-white/2",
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
          <badge.Icon aria-hidden="true" className="size-2.5" strokeWidth={2} />
          <span className="sr-only">{badge.label}</span>
        </span>
      </span>

      <span className="min-w-0">
        <span className="text-ui text-fog block">
          <span className={cn("font-medium", notification.read ? "text-fog" : "text-bone")}>
            {notification.actor.name}
          </span>
          {notification.action}
          <span className="text-mist font-medium">{notification.articleTitle}</span>
        </span>
        {notification.quote ? (
          <span
            className={cn(
              "text-caption text-ash border-graphite-strong mt-2 line-clamp-2 block border-l pl-2",
            )}
          >
            {notification.quote}
          </span>
        ) : null}
      </span>

      <span className="flex flex-col items-end gap-[7px] pt-px">
        <span className="text-meta text-ash tabular-nums">
          {formatRelativeTimeShort(notification.createdAt, FIXTURE_NOW)}
        </span>
        {notification.read ? null : (
          <span
            aria-hidden="true"
            className={cn("from-signal-glint to-signal-sink size-1.5 rounded-full bg-linear-to-b")}
          />
        )}
      </span>
    </Link>
  );
}

export { NotificationRow };
