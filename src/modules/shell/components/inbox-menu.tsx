"use client";

import * as React from "react";
import { BellIcon, BellOffIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { EmptyState } from "@/common-components/feedback/empty-state";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/common-components/ui/popover";
import { cn } from "@/lib/utils";

import { NOTIFICATIONS } from "../data/notifications";
import { NotificationRow } from "./notification-row";

type InboxMenuProps = {
  /** The editor top bar shows a dot; the shell shows a count pill. */
  indicator?: "dot" | "count";
};

/**
 * Inbox bell + panel. Read state is local for the design pass — the real
 * implementation reads `useInboxNotifications()` from Liveblocks.
 */
function InboxMenu({ indicator = "count" }: InboxMenuProps) {
  const [readAll, setReadAll] = React.useState(false);

  const notifications = React.useMemo(
    () => NOTIFICATIONS.map((item) => (readAll ? { ...item, read: true } : item)),
    [readAll],
  );
  const unreadCount = notifications.reduce((total, item) => total + (item.read ? 0 : 1), 0);

  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="subtle" size="icon" className="relative size-10" />}
        aria-label={unreadCount > 0 ? `Inbox, ${unreadCount} unread` : "Inbox"}
      >
        <BellIcon aria-hidden="true" />
        {unreadCount > 0 && indicator === "count" ? (
          <span
            className={cn(
              "from-signal-glint to-signal-sink absolute top-0.5 right-0.5 grid h-4 min-w-4",
              "shadow-count place-items-center rounded-full bg-linear-to-b px-[3px]",
              "text-void text-micro leading-none font-medium tabular-nums",
            )}
          >
            {unreadCount}
          </span>
        ) : null}
        {unreadCount > 0 && indicator === "dot" ? (
          <span
            aria-hidden="true"
            className="bg-signal ring-carbon absolute top-1.5 right-1.5 size-1.5 rounded-full ring-1"
          />
        ) : null}
      </PopoverTrigger>

      <PopoverContent
        className="max-h-[min(520px,var(--available-height))] w-[420px]"
        sideOffset={10}
      >
        <PopoverHeader>
          <PopoverTitle>Inbox</PopoverTitle>
          {unreadCount > 0 ? (
            <span className="text-caption text-ash tabular-nums">{unreadCount} unread</span>
          ) : null}
          <span className="flex-1" />
          <Button
            variant="subtle"
            size="sm"
            className="h-8"
            disabled={unreadCount === 0}
            onClick={() => setReadAll(true)}
          >
            Mark All Read
          </Button>
        </PopoverHeader>

        {notifications.length > 0 ? (
          <div aria-live="polite" className="min-h-0 overflow-y-auto">
            {notifications.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={BellOffIcon}
            size="sm"
            title="You're all caught up"
            description="Mentions and replies land here as soon as someone needs you."
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

export { InboxMenu };
