import { cn } from "@/lib/utils";

type BrandMarkProps = {
  /** Renders the "LiveDocs" wordmark next to the glyph. */
  withWordmark?: boolean;
  size?: "sm" | "md";
  className?: string;
};

/**
 * The violet glyph is the brand mark. It is the one place a violet gradient
 * appears outside a primary action.
 */
function BrandMark({ withWordmark = false, size = "md", className }: BrandMarkProps) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "from-violet-glint to-violet-sink grid shrink-0 place-items-center rounded-md bg-linear-[140deg,var(--tw-gradient-stops)]",
          size === "md" ? "shadow-brand size-5" : "size-[18px]",
        )}
      >
        <span className="bg-paper size-1.5 rounded-full" />
      </span>
      {withWordmark ? <span className="text-body-sm text-paper font-medium">LiveDocs</span> : null}
    </span>
  );
}

export { BrandMark };
