"use client";
import * as React from "react";
import { LiveblocksProvider, RoomProvider, useErrorListener } from "@liveblocks/react";
import { roomIdFor } from "@/modules/collaboration/utils/presence";

const LIVEBLOCKS_BADGE = "liveblocks-badge";
const ACCESS_ENDED = "Your access to this article ended, or the article was removed.";

/**
 * One Liveblocks client per article and role, so a role change starts a fresh connection. The
 * room's permissions are enforced by Liveblocks on every connect; sharing changes reconnect the
 * room, and a removed member is refused with 4001.
 */
export function CollaborationRoom({
  articleId,
  onRefused,
  children,
}: {
  articleId: string;
  /**
   * Our auth endpoint or Liveblocks refused the room. `retryable` is false when realtime isn't
   * configured; otherwise the caller checks our grants, since a new grant can be refused briefly.
   */
  onRefused: (message: string, retryable: boolean) => void;
  children: React.ReactNode;
}) {
  const refused = React.useRef(onRefused);
  React.useEffect(() => {
    refused.current = onRefused;
  }, [onRefused]);
  const authenticate = React.useCallback(async (room?: string) => {
    const response = await fetch("/api/liveblocks-auth", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room }),
    });
    if (response.ok) return response.json();
    const result = await response.json().catch(() => null);
    const message: string = result?.error?.message ?? "Live collaboration is unavailable.";
    // Permanent refusals stop the client from retrying; anything else is retried with backoff.
    if (
      [401, 403, 404].includes(response.status) ||
      result?.error?.code === "REALTIME_NOT_CONFIGURED"
    ) {
      refused.current(message, result?.error?.code !== "REALTIME_NOT_CONFIGURED");
      return { error: "forbidden", reason: message };
    }
    throw new Error(message);
  }, []);
  // Liveblocks Free shows its badge once a room connects and never takes it down, so it would
  // stay over every page after leaving the article (on Settings it covered the save button).
  // Leaving removes it; the next room puts it back. Bottom-left keeps it clear of the toasts.
  React.useEffect(() => () => document.getElementById(LIVEBLOCKS_BADGE)?.remove(), []);
  return (
    <LiveblocksProvider
      authEndpoint={authenticate}
      badgeLocation="bottom-left"
      preventUnsavedChanges
    >
      <RoomProvider id={roomIdFor(articleId)} initialPresence={{}}>
        <RefusalListener onRefused={refused} />
        {children}
      </RoomProvider>
    </LiveblocksProvider>
  );
}

function RefusalListener({
  onRefused,
}: {
  onRefused: React.RefObject<(message: string, retryable: boolean) => void>;
}) {
  useErrorListener((error) => {
    if (error.context.type === "ROOM_CONNECTION_ERROR" && error.context.code === 4001)
      onRefused.current(ACCESS_ENDED, true);
  });
  return null;
}
