"use client";
import * as React from "react";
import { LiveblocksProvider, RoomProvider } from "@liveblocks/react";
import { roomIdFor } from "@/modules/collaboration/utils/presence";

/**
 * One Liveblocks client per article and role. Remounting on a role change discards any cached
 * token, so a downgraded Editor reconnects read-only (or is refused) instead of keeping write.
 */
export function CollaborationRoom({
  articleId,
  onRefused,
  children,
}: {
  articleId: string;
  /** Our auth endpoint refused the room: access ended, or realtime is not configured. */
  onRefused: (message: string) => void;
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
      refused.current(message);
      return { error: "forbidden", reason: message };
    }
    throw new Error(message);
  }, []);
  return (
    <LiveblocksProvider authEndpoint={authenticate} preventUnsavedChanges>
      <RoomProvider id={roomIdFor(articleId)} initialPresence={{}}>
        {children}
      </RoomProvider>
    </LiveblocksProvider>
  );
}
