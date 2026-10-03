import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Keep our type-scale utilities distinct from text-color utilities.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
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
