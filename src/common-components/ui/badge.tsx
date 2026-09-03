import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  [
    "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1",
    "text-meta font-medium whitespace-nowrap",
    "[&>svg]:pointer-events-none [&>svg]:size-3",
  ],
  {
    variants: {
      variant: {
        /** The default role badge: neutral, never competing with the action. */
        neutral: "text-fog bg-white/5 shadow-[inset_0_0_0_1px_var(--color-graphite)]",
        strong: "text-mist bg-white/5 shadow-[inset_0_0_0_1px_var(--color-graphite-strong)]",
        /** Reserved for `Owner` — the one role that earns brand colour. */
        violet:
          "text-violet-tint bg-violet/14 shadow-[inset_0_0_0_1px_--alpha(var(--color-violet)/34%)]",
        success:
          "text-success bg-success/12 shadow-[inset_0_0_0_1px_--alpha(var(--color-success)/24%)]",
        danger:
          "text-danger bg-danger/12 shadow-[inset_0_0_0_1px_--alpha(var(--color-danger)/24%)]",
        warning:
          "text-warning bg-warning/12 shadow-[inset_0_0_0_1px_--alpha(var(--color-warning)/24%)]",
        info: "text-info bg-info/12 shadow-[inset_0_0_0_1px_--alpha(var(--color-info)/24%)]",
      },
      shape: {
        tag: "rounded-sm px-1.5",
        pill: "rounded-full px-2",
      },
    },
    defaultVariants: {
      variant: "neutral",
      shape: "tag",
    },
  },
);

function Badge({
  className,
  variant,
  shape,
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn(badgeVariants({ variant, shape }), className) },
      props,
    ),
    render,
    state: { slot: "badge", variant },
  });
}

export { Badge, badgeVariants };
