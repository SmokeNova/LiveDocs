"use client";
import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useBroadcastEvent, useEventListener } from "@liveblocks/react";
import { articleRequest } from "@/modules/articles/data/articles-client";
import type { ArticleDetail } from "@/modules/articles/types";

const DEBOUNCE_MS = 600;

/**
 * Titles are saved over HTTP (the last rename wins) and announced to the room so everyone's
 * heading updates at once. Saves run one at a time so an older request never lands last.
 */
export function useTitleSave(articleId: string, initial: string) {
  const client = useQueryClient();
  const broadcast = useBroadcastEvent();
  const [title, setTitle] = React.useState(initial);
  const [state, setState] = React.useState<"idle" | "saving" | "error">("idle");
  const pending = React.useRef<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = React.useRef<Promise<boolean>>(Promise.resolve(true));

  useEventListener(({ event }) => {
    // A local edit in progress wins over a rename that arrives meanwhile.
    if (event.type === "title" && pending.current === null) setTitle(event.title);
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
          body: JSON.stringify({ title: next.trim() || "Untitled" }),
        });
        if (pending.current === next) pending.current = null;
        setState(pending.current === null ? "idle" : "saving");
        client.setQueryData(["article", articleId], saved);
        void client.invalidateQueries({ queryKey: ["articles"] });
        broadcast({ type: "title", title: saved.title });
        return true;
      } catch {
        setState("error");
        return false;
      }
    });
    return chain.current;
  }, [articleId, broadcast, client]);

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

  React.useEffect(() => () => clearTimeout(timer.current), []);
  const isDirty = React.useCallback(() => pending.current !== null, []);
  return { title, state, change, save, isDirty };
}
