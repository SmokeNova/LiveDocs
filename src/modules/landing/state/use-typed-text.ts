"use client";

import * as React from "react";

const STEP_MS = 42;
const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Types `text` out a character at a time while `active`, then holds it, starting over each time it
 * becomes active. Inactive, or for people who prefer reduced motion, it shows the whole text.
 */
export function useTypedText(text: string, active: boolean) {
  const reduced = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  const [elapsed, setElapsed] = React.useState(0);
  React.useEffect(() => {
    if (!active || reduced) return;
    const start = performance.now();
    const total = text.length * STEP_MS;
    let frame = requestAnimationFrame(function tick(now) {
      setElapsed(now - start);
      if (now - start < total) frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      // The next activation starts from an empty line, not the last one.
      setElapsed(0);
    };
  }, [text, active, reduced]);
  const length = !active || reduced ? text.length : Math.min(text.length, elapsed / STEP_MS);
  return { typed: text.slice(0, Math.floor(length)), done: length >= text.length };
}
