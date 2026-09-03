import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Blocks sit at the radius of the thing they replace. The shimmer is dropped
 * under `prefers-reduced-motion`, leaving the static fill.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "rounded-md bg-white/4",
        "bg-[linear-gradient(90deg,transparent_0%,--alpha(var(--color-paper)/6%)_50%,transparent_100%)]",
        "animate-shimmer bg-[length:200%_100%]",
        "motion-reduce:animate-none motion-reduce:bg-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
