import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Register custom images and type sizes so solid surfaces and text colors survive merging.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "bg-image": [
        {
          bg: [
            "surface-wash",
            "header-sheen",
            "menu-sheen",
            "toast-success",
            "toast-danger",
            "toast-info",
            "signal-seal",
          ],
        },
      ],
      "font-size": [
        {
          text: [
            "micro",
            "label",
            "meta",
            "caption",
            "ui",
            "body-sm",
            "body",
            "body-lg",
            "lead",
            "subheading",
            "heading",
            "heading-lg",
            "heading-xl",
            "title",
            "section",
            "hero",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
