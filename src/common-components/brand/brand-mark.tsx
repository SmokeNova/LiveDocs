import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  /** Renders the "LiveDocs" wordmark next to the glyph. */
  withWordmark?: boolean;
  size?: "sm" | "md" | "auth";
  className?: string;
};

/**
 * The canonical supplied golden-layers logo, shared by every app surface.
 */
function BrandMark({ withWordmark = false, size = "md", className }: BrandMarkProps) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <Image
        src="/brand/livedocs-logo.png"
        alt={withWordmark ? "" : "LiveDocs"}
        width={1272}
        height={1237}
        sizes={size === "auth" ? "112px" : "28px"}
        preload={size === "auth"}
        className={cn(
          "shrink-0 object-contain",
          size === "auth" ? "size-28" : size === "md" ? "size-7" : "size-6",
        )}
      />
      {withWordmark ? <span className="text-body-sm text-paper font-medium">LiveDocs</span> : null}
    </span>
  );
}

export { BrandMark };
