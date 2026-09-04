import * as React from "react";

import { cn } from "@/lib/utils";

/** The 11px uppercase eyebrow used above table headers and rail sections. */
function SectionLabel({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="section-label"
      className={cn("text-label text-ash font-medium tracking-[0.06em] uppercase", className)}
      {...props}
    />
  );
}

export { SectionLabel };
