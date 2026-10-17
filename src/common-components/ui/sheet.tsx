"use client";

import * as React from "react";
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { cn } from "@/lib/utils";

/**
 * shadcn's Sheet, built on Base UI's Dialog and restyled onto LiveDocs tokens. A sheet is a
 * dialog that slides in from an edge; on phones it carries panels that are rails on desktop.
 */
function Sheet(props: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger(props: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose(props: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "bg-void/72 fixed inset-0 isolate z-50 duration-(--duration-base)",
        "supports-backdrop-filter:backdrop-blur-[4px] motion-reduce:animate-none",
        "data-open:animate-in data-open:fade-in-0",
        "data-closed:animate-out data-closed:fade-out-0",
        className,
      )}
      {...props}
    />
  );
}

const SIDE_CLASS = {
  bottom: [
    "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t",
    "data-open:slide-in-from-bottom data-closed:slide-out-to-bottom",
  ],
  right: [
    "inset-y-0 right-0 w-[min(400px,calc(100vw-48px))] border-l",
    "data-open:slide-in-from-right data-closed:slide-out-to-right",
  ],
} as const;

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: keyof typeof SIDE_CLASS;
  showCloseButton?: boolean;
}) {
  return (
    <SheetPrimitive.Portal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "bg-carbon border-graphite text-mist shadow-palette fixed z-50 flex flex-col outline-none",
          "duration-(--duration-base) ease-(--ease-out) motion-reduce:animate-none",
          "data-open:animate-in data-closed:animate-out",
          SIDE_CLASS[side],
          className,
        )}
        {...props}
      >
        {side === "bottom" ? (
          <span
            aria-hidden="true"
            className="bg-graphite-strong mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full"
          />
        ) : null}
        {children}
        {showCloseButton ? (
          <SheetPrimitive.Close
            render={<Button variant="subtle" size="icon-sm" className="absolute top-4 right-4" />}
          >
            <XIcon aria-hidden="true" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        ) : null}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex shrink-0 flex-col gap-1 px-5 pt-4 pr-14 pb-3", className)}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-body-lg text-paper font-medium", className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-caption text-fog", className)}
      {...props}
    />
  );
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger };
