"use client";

import * as React from "react";

import { THREADS } from "../data/room";
import type { CommentThread } from "../types";

type RailTab = "comments" | "insights";

type EditorRoomValue = {
  threads: CommentThread[];
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  /** Opens the rail on the comments tab and focuses a thread. */
  focusThread: (id: string) => void;
  toggleResolved: (id: string) => void;
  addReply: (id: string, body: string) => void;
  showResolved: boolean;
  setShowResolved: (show: boolean) => void;
  railOpen: boolean;
  setRailOpen: (open: boolean) => void;
  railTab: RailTab;
  setRailTab: (tab: RailTab) => void;
  openInsights: () => void;
  unresolvedCount: number;
};

const EditorRoomContext = React.createContext<EditorRoomValue | null>(null);

type EditorRoomProviderProps = {
  children: React.ReactNode;
  /** Blank documents start with the rail closed — there is nothing in it yet. */
  initialRailOpen?: boolean;
  seedThreads?: CommentThread[];
};

/**
 * Room-scoped UI state for the editor: which thread is focused, whether the
 * rail is open and on which tab. Document content itself is *not* here — in
 * the functional build it lives in the Y.Doc and is never mirrored into React
 * state.
 */
export function EditorRoomProvider({
  children,
  initialRailOpen = true,
  seedThreads = THREADS,
}: EditorRoomProviderProps) {
  const [threads, setThreads] = React.useState<CommentThread[]>(seedThreads);
  const [activeThreadId, setActiveThreadId] = React.useState<string | null>(
    seedThreads[0]?.id ?? null,
  );
  const [showResolved, setShowResolved] = React.useState(false);
  const [railOpen, setRailOpen] = React.useState(initialRailOpen);
  const [railTab, setRailTab] = React.useState<RailTab>("comments");

  const focusThread = React.useCallback((id: string) => {
    setActiveThreadId(id);
    setRailOpen(true);
    setRailTab("comments");
  }, []);

  const toggleResolved = React.useCallback((id: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id ? { ...thread, resolved: !thread.resolved } : thread,
      ),
    );
  }, []);

  const addReply = React.useCallback((id: string, body: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === id
          ? {
              ...thread,
              replies: [
                ...thread.replies,
                {
                  id: `${id}-r${thread.replies.length + 1}`,
                  author: thread.replies[0]?.author ?? thread.author,
                  createdAt: new Date().toISOString(),
                  body,
                },
              ],
            }
          : thread,
      ),
    );
  }, []);

  const openInsights = React.useCallback(() => {
    setRailOpen(true);
    setRailTab("insights");
  }, []);

  const unresolvedCount = React.useMemo(
    () => threads.reduce((total, thread) => total + (thread.resolved ? 0 : 1), 0),
    [threads],
  );

  const value = React.useMemo<EditorRoomValue>(
    () => ({
      threads,
      activeThreadId,
      setActiveThreadId,
      focusThread,
      toggleResolved,
      addReply,
      showResolved,
      setShowResolved,
      railOpen,
      setRailOpen,
      railTab,
      setRailTab,
      openInsights,
      unresolvedCount,
    }),
    [
      threads,
      activeThreadId,
      focusThread,
      toggleResolved,
      addReply,
      showResolved,
      railOpen,
      railTab,
      openInsights,
      unresolvedCount,
    ],
  );

  return <EditorRoomContext.Provider value={value}>{children}</EditorRoomContext.Provider>;
}

export function useEditorRoom(): EditorRoomValue {
  const value = React.useContext(EditorRoomContext);
  if (!value) throw new Error("useEditorRoom must be used inside <EditorRoomProvider>");
  return value;
}
