"use client";

import * as React from "react";

import type { Toast, ToastTone } from "../types";

type WorkspaceChromeValue = {
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  toasts: Toast[];
  /** Fire-and-forget confirmation. Design-phase stand-in for `sonner`. */
  notify: (message: string, tone?: ToastTone) => void;
};

const WorkspaceChromeContext = React.createContext<WorkspaceChromeValue | null>(null);

const TOAST_DURATION = 2600;

/**
 * The small amount of chrome state that genuinely needs to be shared: the
 * command palette (openable from anywhere, including ⌘K) and transient
 * confirmations. Everything else — menus, popovers, dialogs — owns its own
 * open state inside the primitive that renders it.
 */
export function WorkspaceChromeProvider({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const timers = React.useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const notify = React.useCallback((message: string, tone: ToastTone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);

    const timer = setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
      timers.current.delete(id);
    }, TOAST_DURATION);

    timers.current.set(id, timer);
  }, []);

  React.useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const value = React.useMemo<WorkspaceChromeValue>(
    () => ({ paletteOpen, setPaletteOpen, toasts, notify }),
    [paletteOpen, toasts, notify],
  );

  return (
    <WorkspaceChromeContext.Provider value={value}>{children}</WorkspaceChromeContext.Provider>
  );
}

export function useWorkspaceChrome(): WorkspaceChromeValue {
  const value = React.useContext(WorkspaceChromeContext);
  if (!value) {
    throw new Error("useWorkspaceChrome must be used inside <WorkspaceChromeProvider>");
  }
  return value;
}
