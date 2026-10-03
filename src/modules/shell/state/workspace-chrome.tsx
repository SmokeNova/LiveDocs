"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import type { Toast, ToastTone } from "../types";

type WorkspaceChromeValue = {
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  toasts: Toast[];
  /** Fire-and-forget confirmation. Design-phase stand-in for `sonner`. */
  notify: (message: string, tone?: ToastTone) => void;
  setNavigationGuard: (guard: (() => Promise<boolean>) | null) => void;
  navigate: (href: string) => Promise<void>;
  canLeave: () => Promise<boolean>;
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
    () => ({ paletteOpen, setPaletteOpen, toasts, notify, navigate, setNavigationGuard, canLeave }),
    [paletteOpen, toasts, notify, navigate, setNavigationGuard, canLeave],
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
