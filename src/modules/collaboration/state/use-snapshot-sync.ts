"use client";
import * as React from "react";
import { useClient } from "@liveblocks/react";

const IDLE_MS = 10_000;
const MAX_WAIT_MS = 30_000;
const SETTLE_MS = 2_000;

/**
 * Asks the server to copy the live document into Postgres a few seconds after this person stops
 * typing, and once more on leaving. The server reads Liveblocks itself; nothing is uploaded here.
 */
export type SnapshotResult = { updated: boolean; problem?: string };

export function useSnapshotSync(
  articleId: string,
  enabled: boolean,
  onSynced: (result: SnapshotResult) => void,
) {
  const client = useClient();
  const pending = React.useRef(false);
  const idle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const deadline = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const synced = React.useRef(onSynced);
  React.useEffect(() => {
    synced.current = onSynced;
  }, [onSynced]);

  const flush = React.useCallback(
    async ({ leaving = false, force = false } = {}) => {
      clearTimeout(idle.current);
      clearTimeout(deadline.current);
      deadline.current = undefined;
      if (!enabled || (!pending.current && !force)) return;
      pending.current = false;
      // In-app navigation can wait briefly for the last keystrokes to reach Liveblocks.
      const started = Date.now();
      while (
        !leaving &&
        client.getSyncStatus() !== "synchronized" &&
        Date.now() - started < SETTLE_MS
      )
        await new Promise((resolve) => setTimeout(resolve, 100));
      try {
        const response = await fetch(`/api/articles/${articleId}/sync`, {
          method: "POST",
          keepalive: leaving,
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (response.ok && !leaving) synced.current((await response.json()) as SnapshotResult);
      } catch {
        // The live document is unaffected; the next sync catches the snapshot up.
      }
    },
    [articleId, client, enabled],
  );

  const schedule = React.useCallback(() => {
    if (!enabled) return;
    pending.current = true;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => void flush(), IDLE_MS);
    deadline.current ??= setTimeout(() => void flush(), MAX_WAIT_MS);
  }, [enabled, flush]);

  React.useEffect(() => {
    const leave = () => void flush({ leaving: true });
    const hidden = () => document.visibilityState === "hidden" && leave();
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hidden);
      leave();
    };
  }, [flush]);

  return { schedule, flush };
}
