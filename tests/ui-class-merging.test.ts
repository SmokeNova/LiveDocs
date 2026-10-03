import { describe, expect, it } from "vitest";

import { cn } from "../src/lib/utils";

describe("design token class merging", () => {
  it.each(["surface-wash", "header-sheen", "menu-sheen"])(
    "preserves the opaque surface under %s",
    (image) => {
      expect(cn("bg-carbon", `bg-${image}`)).toBe(`bg-carbon bg-${image}`);
      expect(cn(`bg-${image}`, "bg-carbon", "bg-obsidian")).toBe(`bg-${image} bg-obsidian`);
    },
  );

  it("still replaces competing background images", () => {
    expect(cn("bg-surface-wash", "bg-header-sheen")).toBe("bg-header-sheen");
  });

  it("keeps the custom type scale independent from text color", () => {
    expect(cn("text-ui text-fog", "text-body text-bone")).toBe("text-body text-bone");
  });
});
