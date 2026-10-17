"use client";
import * as React from "react";

const HEADINGS = ".livedocs-editor h1, .livedocs-editor h2, .livedocs-editor h3";
/** A heading counts as current once it reaches this far below the top of the scroll area. */
const READING_LINE = 120;

/**
 * The outline index of the section being read in `#editor-scroll`, or -1 without headings.
 * Recomputed on scroll (once per frame) and whenever the document's headings change.
 */
export function useActiveHeading(headingCount: number, enabled = true) {
  const [active, setActive] = React.useState(-1);
  React.useEffect(() => {
    const scroller = document.getElementById("editor-scroll");
    if (!enabled || !scroller) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = scroller.getBoundingClientRect().top + READING_LINE;
      const headings = scroller.querySelectorAll<HTMLElement>(HEADINGS);
      let current = headings.length ? 0 : -1;
      headings.forEach((heading, index) => {
        if (heading.getBoundingClientRect().top <= top) current = index;
      });
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    scroller.addEventListener("scroll", schedule, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [enabled, headingCount]);
  return active;
}
