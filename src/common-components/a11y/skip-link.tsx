import { cn } from "@/lib/utils";

/**
 * Visible only on focus. Sits first in the tab order so keyboard users can
 * jump past the top bar straight into the page content.
 */
function SkipLink({ targetId = "main-content" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className={cn(
        "sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3",
        "focus-visible:bg-obsidian focus-visible:z-100 focus-visible:rounded-md",
        "focus-visible:border-graphite focus-visible:border focus-visible:px-3 focus-visible:py-2",
        "focus-visible:text-caption focus-visible:text-mist",
      )}
    >
      Skip to content
    </a>
  );
}

export { SkipLink };
