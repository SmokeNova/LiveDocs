"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const Select = SelectPrimitive.Root;

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return <SelectPrimitive.Group data-slot="select-group" className={cn(className)} {...props} />;
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("min-w-0 flex-1 truncate text-left", className)}
      {...props}
    />
  );
}

/**
 * `size="sm"` is the compact inline variant used inside rows; `variant="ghost"` drops the field
 * chrome so a role choice can sit quietly beside a person's name.
 */
function SelectTrigger({
  className,
  size = "default",
  variant = "field",
  children,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: "sm" | "default";
  variant?: "field" | "ghost";
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      data-variant={variant}
      className={cn(
        "text-ui text-bone focus-visible:ring-signal/50 data-popup-open:border-graphite-strong flex cursor-pointer items-center gap-2 rounded-lg whitespace-nowrap transition-[background-color,border-color,color] duration-(--duration-fast) outline-none select-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
        "data-[variant=field]:border-graphite data-[variant=field]:bg-carbon data-[variant=field]:hover:border-graphite-strong data-[variant=field]:border",
        "data-[variant=ghost]:text-mist data-[variant=ghost]:hover:bg-white/5 data-[variant=ghost]:data-popup-open:bg-white/6",
        "data-[size=default]:h-10 data-[size=default]:px-3 data-[size=sm]:h-8 data-[size=sm]:px-2.5",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={<ChevronsUpDownIcon aria-hidden="true" className="text-fog size-3.5" />}
      />
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  alignItemWithTrigger = false,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="isolate z-50 outline-none"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          className={cn(
            "border-graphite bg-obsidian bg-menu-sheen text-mist shadow-menu data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 relative z-50 max-h-(--available-height) max-w-[calc(100vw-32px)] min-w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-xl border p-1.5 duration-(--duration-fast) ease-(--ease-out) outline-none motion-reduce:animate-none",
            className,
          )}
          {...props}
        >
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

/** Items can carry a second line explaining the choice, like a role's permissions. */
function SelectItem({
  className,
  children,
  description,
  variant = "default",
  ...props
}: SelectPrimitive.Item.Props & {
  description?: React.ReactNode;
  variant?: "default" | "destructive";
}) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      data-variant={variant}
      className={cn(
        "text-ui text-mist data-highlighted:text-paper data-[variant=destructive]:text-danger data-[variant=destructive]:data-highlighted:bg-danger/12 relative flex min-h-10 cursor-pointer items-start gap-3 rounded-lg py-2 pr-9 pl-3 transition-colors duration-(--duration-fast) outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-white/6 motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-col">
        <SelectPrimitive.ItemText className="leading-6">{children}</SelectPrimitive.ItemText>
        {description ? (
          <span className="text-caption text-fog max-w-56 whitespace-normal">{description}</span>
        ) : null}
      </span>
      <SelectPrimitive.ItemIndicator
        render={
          <span className="text-signal pointer-events-none absolute top-3 right-3 flex size-4 items-center justify-center" />
        }
      >
        <CheckIcon aria-hidden="true" className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("bg-graphite-soft -mx-1.5 my-1.5 h-px", className)}
      {...props}
    />
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
