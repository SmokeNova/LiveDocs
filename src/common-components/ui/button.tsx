import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * The LiveDocs button vocabulary.
 *
 * `primary` is the single highest-emphasis action in a view — one per screen.
 * Everything else demotes to a signal ghost, a neutral ghost, or a subtle
 * button. Signal yellow is never used decoratively.
 */
const buttonVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap",
    "border border-transparent bg-clip-padding font-medium select-none",
    "transition-[background-color,border-color,box-shadow,color,filter]",
    "duration-(--duration-fast) ease-(--ease-out) motion-reduce:transition-none",
    "disabled:pointer-events-none disabled:cursor-not-allowed",
    // `focusableWhenDisabled` keeps hover and focus (so a tooltip can say why) via aria-disabled.
    "aria-disabled:cursor-not-allowed",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary: [
          "bg-linear-to-b from-signal-lift via-signal via-55% to-signal-sink",
          "border-signal/50 text-void shadow-action",
          "hover:brightness-105 hover:shadow-action-hover active:brightness-95",
          "disabled:from-graphite disabled:via-graphite disabled:to-graphite",
          "disabled:border-graphite disabled:text-ash disabled:shadow-none",
          "aria-disabled:from-graphite aria-disabled:via-graphite aria-disabled:to-graphite",
          "aria-disabled:border-graphite aria-disabled:text-ash aria-disabled:shadow-none",
          "aria-disabled:hover:shadow-none aria-disabled:hover:brightness-100",
        ],
        "accent-ghost": [
          "bg-linear-to-b from-signal/10 to-signal/5",
          "border-signal/24 text-signal-tint shadow-accent-ghost",
          "hover:border-signal/40 hover:text-signal-pale hover:shadow-accent-ghost-hover",
        ],
        outline: [
          "border-graphite text-mist bg-transparent",
          "hover:border-smoke hover:bg-white/4",
          "aria-expanded:border-smoke aria-expanded:bg-white/4",
        ],
        subtle: [
          "text-fog bg-transparent",
          "hover:text-mist hover:bg-white/4",
          "aria-expanded:text-mist aria-expanded:bg-white/7",
        ],
        destructive: ["bg-danger text-void hover:brightness-105 active:brightness-95"],
        "destructive-outline": ["border-danger/40 text-danger bg-transparent hover:bg-danger/12"],
        link: "text-signal-bright underline-offset-2 hover:underline",
      },
      size: {
        xs: "text-meta h-6 rounded-md px-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "text-meta h-7 rounded-md px-2.5 [&_svg:not([class*='size-'])]:size-3.5",
        default: "text-ui h-9 rounded-lg px-3 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "text-ui h-10 rounded-lg px-4 [&_svg:not([class*='size-'])]:size-4",
        icon: "size-9 rounded-lg [&_svg:not([class*='size-'])]:size-4",
        "icon-sm": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        /** 28×28 — the editor toolbar's one permitted sub-32px target. */
        "icon-toolbar": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
