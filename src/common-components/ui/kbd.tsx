import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Keyboard shortcut chip. `translate="no"` keeps auto-translation from
 * mangling the glyphs, and the non-breaking space in callers keeps
 * multi-key shortcuts on one line.
 */
function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      translate="no"
      className={cn(
        "border-graphite text-fog inline-flex shrink-0 items-center rounded-sm border",
        "bg-white/5 px-1.5 py-px font-mono text-[11px] leading-none",
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
