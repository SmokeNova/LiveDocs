"use client";

import * as React from "react";
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";

import { cn } from "@/lib/utils";

/**
 * Circular avatar with an initials fallback.
 *
 * Presence rings are not baked in here — they are a collaboration concern and
 * live in `@/modules/collaboration`, because the ring colour and the gap ring
 * both depend on the surface the avatar is sitting on.
 */
function Avatar({ className, ...props }: AvatarPrimitive.Root.Props) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn("relative flex size-7 shrink-0 rounded-full select-none", className)}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("aspect-square size-full rounded-full object-cover", className)}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "bg-graphite text-mist flex size-full items-center justify-center rounded-full",
        "text-micro font-medium tracking-normal uppercase",
        className,
      )}
      {...props}
    />
  );
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="avatar-group" className={cn("flex items-center", className)} {...props} />;
}

export { Avatar, AvatarImage, AvatarFallback, AvatarGroup };
