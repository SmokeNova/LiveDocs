"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

import { cn } from "@/lib/utils";

/** 32×18 track, 14px thumb, violet when on — per the design system. */
function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "group/switch relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full",
        "border border-transparent p-0.5 outline-none",
        "transition-[background,box-shadow] duration-(--duration-base) ease-(--ease-out)",
        "data-unchecked:bg-graphite",
        "data-checked:from-violet-lift data-checked:to-violet-sink data-checked:bg-linear-to-b",
        "data-checked:shadow-[0_0_0_1px_--alpha(var(--color-violet)/50%),0_0_12px_-2px_--alpha(var(--color-violet)/95%)]",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "bg-paper pointer-events-none block size-3.5 rounded-full",
          "transition-transform duration-(--duration-base) ease-(--ease-out)",
          "data-checked:translate-x-3.5 data-unchecked:translate-x-0",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
