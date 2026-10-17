"use client";
import * as React from "react";
import { useRoom } from "@liveblocks/react";
import { getYjsProviderForRoom } from "@liveblocks/yjs";

/** True once the room's document has loaded, so an empty editor never flashes before content. */
export function useDocumentSynced() {
  const room = useRoom();
  // Same options as the Tiptap extension, which shares this cached provider.
  const provider = getYjsProviderForRoom(room, {
    enablePermanentUserData: false,
    offlineSupport_experimental: false,
  });
  const subscribe = React.useCallback(
    (callback: () => void) => {
      provider.on("sync", callback);
      return () => provider.off("sync", callback);
    },
    [provider],
  );
  const [synced, setSynced] = React.useState(false);
  const current = React.useSyncExternalStore(
    subscribe,
    () => provider.synced,
    () => false,
  );
  // Once loaded stays loaded; reconnects keep the local document on screen.
  if (current && !synced) setSynced(true);
  return synced || current;
}
