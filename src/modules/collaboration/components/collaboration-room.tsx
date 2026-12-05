"use client";
import * as React from "react";
import { RealtimeProvider, useErrorListener } from "@realtime/react";
import { RoomProvider } from "@/modules/collaboration/state/room-context";
import { roomIdFor } from "@/modules/collaboration/utils/presence";

const ACCESS_ENDED = "Your access to this article ended, or the article was removed.";
/** The realtime server ended access (4001) or the room was deleted (4004). */
const REFUSED_REASONS = ["access-denied", "room-not-found"];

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
  const authenticate = React.useCallback(async (room: string) => {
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
    // A live copy still being moved is shown at once rather than behind a spinner: moving rooms
    // is a one-off operation, so the person is asked to come back instead of waiting.
    const code = result?.error?.code;
    if (
      [401, 403, 404].includes(response.status) ||
      code === "REALTIME_NOT_CONFIGURED" ||
      code === "ROOM_NOT_READY"
    ) {
      refused.current(message, code !== "REALTIME_NOT_CONFIGURED" && code !== "ROOM_NOT_READY");
      return { error: "forbidden", reason: message };
    }
    throw new Error(message);
  }, []);
  return (
    <RealtimeProvider
      authEndpoint={authenticate}
      url={process.env.NEXT_PUBLIC_REALTIME_URL}
      preventUnsavedChanges
    >
      <RoomProvider id={roomIdFor(articleId)} initialPresence={{}}>
        <RefusalListener onRefused={refused} />
        {children}
      </RoomProvider>
    </RealtimeProvider>
  );
}

function RefusalListener({
  onRefused,
}: {
  onRefused: React.RefObject<(message: string, retryable: boolean) => void>;
}) {
  useErrorListener((error) => {
    // Our grants decide what a refusal means: the caller checks them at once, so a deleted
    // article leaves the editor immediately rather than at the next access poll.
    // A refusal by our own auth endpoint ("auth-refused") was already reported by `authenticate`.
    if (REFUSED_REASONS.includes(error.reason)) onRefused.current(ACCESS_ENDED, true);
  });
  return null;
}
