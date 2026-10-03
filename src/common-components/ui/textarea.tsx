import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "text-mist placeholder:text-ash field-sizing-content w-full resize-none rounded-md",
        "border border-white/8 bg-white/2 px-3 py-2.5",
        "text-caption transition-[border-color,box-shadow] outline-none",
        "hover:border-smoke duration-(--duration-fast)",
        "focus-visible:border-signal focus-visible:shadow-[0_0_0_3px_--alpha(var(--color-signal)/16%)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
