"use client";
import * as React from "react";
import { LiveblocksProvider, RoomProvider, useErrorListener } from "@realtime/react";
import { roomIdFor } from "@/modules/collaboration/utils/presence";

const ACCESS_ENDED = "Your access to this article ended, or the article was removed.";

/** Connects an article to the realtime server using a token from the workspace. */
export function CollaborationRoom({
  articleId,
  onRefused,
  children,
}: {
  articleId: string;
  /**
   * Our auth endpoint or the realtime server refused the room. `retryable` is false when realtime isn't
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
  return (
    <LiveblocksProvider
      authEndpoint={authenticate}
      url={process.env.NEXT_PUBLIC_REALTIME_URL}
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
