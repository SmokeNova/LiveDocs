"use client";
import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useEventListener } from "@/modules/collaboration/state/room-context";
import { articleRequest } from "@/modules/articles/data/articles-client";
import type { ArticleDetail } from "@/modules/articles/types";

const DEBOUNCE_MS = 600;

/** What the server stores for a typed title. */
const stored = (title: string) => title.trim() || "Untitled";

/**
 * Titles are saved over HTTP (the last rename wins) and the server announces each rename to the
 * room so everyone's heading updates at once. Saves run one at a time so an older request never
 * lands last.
 */
export function useTitleSave(articleId: string, initial: string) {
  const client = useQueryClient();
  const [title, setTitle] = React.useState(initial);
  const [state, setState] = React.useState<"idle" | "saving" | "error">("idle");
  const pending = React.useRef<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = React.useRef<Promise<boolean>>(Promise.resolve(true));

  useEventListener(({ event, connectionId }) => {
    // Any member can broadcast, Viewers included, so only the server's announcements count.
    // A local edit in progress wins, and our own rename (with its spaces as typed) is kept.
    if (
      connectionId !== -1 ||
      event.type !== "title" ||
      typeof event.title !== "string" ||
      pending.current !== null
    )
      return;
    const remoteTitle = event.title;
    setTitle((current) => (stored(current) === remoteTitle ? current : remoteTitle));
  });

  const save = React.useCallback(() => {
    clearTimeout(timer.current);
    chain.current = chain.current.then(async () => {
      const next = pending.current;
      if (next === null) return true;
      setState("saving");
      try {
        const saved = await articleRequest<ArticleDetail>(`/api/articles/${articleId}`, {
          method: "PATCH",
          body: JSON.stringify({ title: stored(next) }),
        });
        if (pending.current === next) pending.current = null;
        setState(pending.current === null ? "idle" : "saving");
        client.setQueryData(["article", articleId], saved);
        void client.invalidateQueries({ queryKey: ["articles"] });
        return true;
      } catch {
        setState("error");
        return false;
      }
    });
    return chain.current;
  }, [articleId, client]);

  const change = React.useCallback(
    (value: string) => {
      setTitle(value);
      pending.current = value;
      setState("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(), DEBOUNCE_MS);
    },
    [save],
  );

  /** A deliberate rename: saved at once, resolving to whether it was stored. */
  const commit = React.useCallback(
    (value: string) => {
      setTitle(value);
      pending.current = value;
      setState("saving");
      return save();
    },
    [save],
  );

  React.useEffect(() => () => clearTimeout(timer.current), []);
  const isDirty = React.useCallback(() => pending.current !== null, []);
  return { title, state, change, commit, save, isDirty };
}
