import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * How much of a limit is used: "7 of 20 articles" over a hairline track. The fill turns to the
 * warning colour once nothing is left, so a full limit reads before anyone hits it.
 */
export function UsageMeter({
  used,
  max,
  noun,
  className,
}: {
  used: number;
  max: number;
  /** Plural, lowercase: "articles", "people". */
  noun: string;
  className?: string;
}) {
  const full = used >= max;
  const label = `${used} of ${max} ${noun}`;
  return (
    <div
      role="meter"
      aria-label={noun.charAt(0).toUpperCase() + noun.slice(1)}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(used, max)}
      aria-valuetext={full ? `${label}, limit reached` : label}
      className={cn("flex min-w-28 flex-col gap-1.5", className)}
    >
      <span
        aria-hidden="true"
        className={cn("text-meta tabular-nums", full ? "text-warning" : "text-fog")}
      >
        <span className={full ? undefined : "text-mist"}>{used}</span> of {max} {noun}
      </span>
      <span aria-hidden="true" className="bg-graphite block h-1 overflow-hidden rounded-full">
        <span
          className={cn(
            "block h-full w-(--usage) rounded-full transition-[width] duration-(--duration-base) ease-(--ease-out) motion-reduce:transition-none",
            full ? "bg-warning" : "bg-signal",
          )}
          style={{ "--usage": `${Math.min(100, (used / max) * 100)}%` } as React.CSSProperties}
        />
      </span>
    </div>
  );
}
