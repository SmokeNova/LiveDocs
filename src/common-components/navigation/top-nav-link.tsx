import Link from "next/link";
import type * as React from "react";

import { cn } from "@/lib/utils";

type TopNavLinkProps = React.ComponentProps<typeof Link> & {
  /** Shows the current-location treatment; callers still set the right `aria-current`. */
  active?: boolean;
};

/**
 * A text link in a 64px top bar: the app header's primary nav and the landing header share it,
 * so both read and respond the same way.
 */
function TopNavLink({ active = false, className, ...props }: TopNavLinkProps) {
  return (
    <Link
      data-active={active || undefined}
      className={cn(
        "text-ui inline-flex h-10 items-center rounded-lg px-3 font-medium",
        "transition-[color,background,box-shadow] duration-(--duration-fast)",
        active ? "text-signal-tint bg-white/5" : "text-fog hover:text-mist hover:bg-white/5",
        className,
      )}
      {...props}
    />
  );
}

export { TopNavLink };
