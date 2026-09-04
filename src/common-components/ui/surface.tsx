import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Elevation is borders first. A level-1 card on the canvas is defined by a
 * hairline inset ring and nothing else; only genuinely floating layers
 * (menus, dialogs, popovers) get a real shadow, and those are handled by the
 * primitives that own them.
 */
const surfaceVariants = cva("", {
  variants: {
    level: {
      /** Level 1 — cards, chrome, rails on the canvas. */
      card: "bg-carbon shadow-hairline rounded-xl",
      /** Level 2 — panels nested inside a level-1 surface. */
      panel: "bg-obsidian border-graphite rounded-xl border",
      /** Almost invisible: nested blocks inside a card. */
      inset: "border-graphite rounded-lg border bg-white/2",
    },
    padding: {
      none: "",
      sm: "p-3",
      md: "p-4",
      lg: "p-6",
    },
  },
  defaultVariants: { level: "card", padding: "none" },
});

function Surface({
  className,
  level,
  padding,
  render,
  ...props
}: useRender.ComponentProps<"div"> & VariantProps<typeof surfaceVariants>) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      { className: cn(surfaceVariants({ level, padding }), className) },
      props,
    ),
    render,
    state: { slot: "surface" },
  });
}

export { Surface, surfaceVariants };
