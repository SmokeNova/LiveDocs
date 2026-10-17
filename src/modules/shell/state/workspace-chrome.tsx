"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import type { Toast, ToastOptions, ToastTone } from "../types";
import { addToast, createToast, dismissToast, removeToast } from "../utils/toast-queue";

type WorkspaceChromeValue = {
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  toasts: Toast[];
  /** Fire-and-forget confirmation: a title alone, or a title with detail and an action. */
  notify: (toast: string | ToastOptions, tone?: ToastTone) => void;
  /** Starts a toast's exit animation. */
  dismiss: (id: number) => void;
  /** Drops a toast once its exit animation has finished. */
  removeToast: (id: number) => void;
  setNavigationGuard: (guard: (() => Promise<boolean>) | null) => void;
  navigate: (href: string) => Promise<void>;
  canLeave: () => Promise<boolean>;
};

const WorkspaceChromeContext = React.createContext<WorkspaceChromeValue | null>(null);

/**
 * The small amount of chrome state that genuinely needs to be shared: the
 * command palette (openable from anywhere, including ⌘K) and transient
 * confirmations. Everything else — menus, popovers, dialogs — owns its own
 * open state inside the primitive that renders it.
 */
export function WorkspaceChromeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const navigationGuard = React.useRef<(() => Promise<boolean>) | null>(null);
  const setNavigationGuard = React.useCallback((guard: (() => Promise<boolean>) | null) => {
    navigationGuard.current = guard;
  }, []);
  const canLeave = React.useCallback(
    async () => (navigationGuard.current ? navigationGuard.current() : true),
    [],
  );
  const navigate = React.useCallback(
    async (href: string) => {
      if (!navigationGuard.current || (await navigationGuard.current())) router.push(href);
    },
    [router],
  );
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const notify = React.useCallback((input: string | ToastOptions, tone?: ToastTone) => {
    const options = typeof input === "string" ? { title: input, tone } : input;
    const toast = createToast(options, Date.now() + Math.random());
    setToasts((current) => addToast(current, toast));
  }, []);

  const dismiss = React.useCallback((id: number) => {
    setToasts((current) => dismissToast(current, id));
  }, []);

  const removeFinished = React.useCallback((id: number) => {
    setToasts((current) => removeToast(current, id));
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
    () => ({
      paletteOpen,
      setPaletteOpen,
      toasts,
      notify,
      dismiss,
      removeToast: removeFinished,
      navigate,
      setNavigationGuard,
      canLeave,
    }),
    [paletteOpen, toasts, notify, dismiss, removeFinished, navigate, setNavigationGuard, canLeave],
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
