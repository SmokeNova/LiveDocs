import { cn } from "@/lib/utils";

type BrandMarkProps = {
  /** Renders the "LiveDocs" wordmark next to the glyph. */
  withWordmark?: boolean;
  size?: "sm" | "md";
  className?: string;
};

/**
 * A compact document glyph in the same restrained gradient as primary actions.
 */
function BrandMark({ withWordmark = false, size = "md", className }: BrandMarkProps) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "from-signal-glint to-signal-sink grid shrink-0 place-items-center rounded-md bg-linear-to-br",
          size === "md" ? "shadow-brand size-5" : "size-[18px]",
        )}
      >
        <span className="border-void/80 relative h-3 w-2.5 rounded-xs border">
          <span className="bg-void/80 absolute top-1 left-0.5 h-px w-1" />
          <span className="bg-void/80 absolute top-1.75 left-0.5 h-px w-1" />
        </span>
      </span>
      {withWordmark ? <span className="text-body-sm text-paper font-medium">LiveDocs</span> : null}
    </span>
  );
}

export { BrandMark };
