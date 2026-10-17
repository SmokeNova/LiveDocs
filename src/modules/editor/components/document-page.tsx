import type * as React from "react";
import { cn } from "@/lib/utils";

/** The document page: a raised sheet on the darker canvas, full-bleed on phones. */
export function DocumentPage({
  wide = false,
  hidden = false,
  children,
}: {
  wide?: boolean;
  hidden?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "bg-sheet mx-auto w-full flex-1 px-5 pt-8 pb-32 sm:flex-none sm:rounded-xl sm:px-10 sm:pt-10",
        "sm:min-h-full sm:ring-1 sm:ring-white/6 sm:ring-inset md:px-12",
        wide ? "max-w-(--sheet-width-wide)" : "max-w-(--sheet-width)",
        hidden && "hidden",
      )}
    >
      {children}
    </article>
  );
}
