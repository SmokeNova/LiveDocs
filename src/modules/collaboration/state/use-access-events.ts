"use client";
import * as React from "react";
import { useEventListener, useSelf } from "@/modules/collaboration/state/room-context";

/**
 * Re-checks this person's grant as soon as the room says something changed, instead of waiting
 * for the next poll: the server announces sharing changes, and the realtime client reports read-only
 * access after a downgrade reconnects the room.
 */
export function useAccessEvents(editable: boolean, recheck: () => void) {
  const canWrite = useSelf((self) => self.canWrite);
  const latest = React.useRef(recheck);
  React.useEffect(() => {
    latest.current = recheck;
  }, [recheck]);
  useEventListener(({ event, connectionId }) => {
    if (connectionId === -1 && event.type === "access") latest.current();
  });
  React.useEffect(() => {
    if (editable && canWrite === false) latest.current();
  }, [canWrite, editable]);
}
