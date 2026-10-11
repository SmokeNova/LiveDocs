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
        "bg-[linear-gradient(100deg,transparent_30%,--alpha(var(--color-signal)/14%)_50%,transparent_70%)]",
        "animate-shimmer bg-[length:200%_100%]",
        "motion-reduce:animate-none motion-reduce:bg-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
