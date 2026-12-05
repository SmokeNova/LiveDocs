"use client";
import * as React from "react";
import { useIsDocumentSynced } from "@realtime/react";

/** True once the room's document has loaded, so an empty editor never flashes before content. */
export function useDocumentSynced() {
  const current = useIsDocumentSynced();
  const [synced, setSynced] = React.useState(false);
  // Once loaded stays loaded; reconnects keep the local document on screen.
  if (current && !synced) setSynced(true);
  return synced || current;
}
