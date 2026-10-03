"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-3", className)}
      {...props}
    />
  );
}

const tabsListVariants = cva("group/tabs-list inline-flex w-fit items-center", {
  variants: {
    variant: {
      /** The design's default: a signal-lit pill inside a hairline trough. */
      segmented: "border-graphite gap-[3px] rounded-lg border bg-white/2 p-[3px]",
      /** Underline tabs, sitting on a hairline baseline. */
      line: "border-graphite gap-1 border-b",
    },
  },
  defaultVariants: { variant: "segmented" },
});

function TabsList({
  className,
  variant,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant ?? "segmented"}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "text-fog text-caption relative inline-flex cursor-pointer items-center justify-center gap-1.5",
        "font-medium whitespace-nowrap transition-[color,background,box-shadow]",
        "hover:text-mist duration-(--duration-fast) outline-none",
        "disabled:pointer-events-none disabled:opacity-50",
        // Segmented
        "group-data-[variant=segmented]/tabs-list:rounded-md",
        "group-data-[variant=segmented]/tabs-list:px-3",
        "group-data-[variant=segmented]/tabs-list:py-1.5",
        "group-data-[variant=segmented]/tabs-list:data-active:text-signal-tint",
        "group-data-[variant=segmented]/tabs-list:data-active:bg-linear-to-b",
        "group-data-[variant=segmented]/tabs-list:data-active:from-signal/12",
        "group-data-[variant=segmented]/tabs-list:data-active:to-signal/5",
        "group-data-[variant=segmented]/tabs-list:data-active:shadow-selected",
        // Line
        "group-data-[variant=line]/tabs-list:px-3",
        "group-data-[variant=line]/tabs-list:py-2",
        "group-data-[variant=line]/tabs-list:-mb-px",
        "group-data-[variant=line]/tabs-list:border-b-2",
        "group-data-[variant=line]/tabs-list:border-transparent",
        "group-data-[variant=line]/tabs-list:data-active:border-signal",
        "group-data-[variant=line]/tabs-list:data-active:text-paper",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
