import { z } from "zod";

export const accountSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer"),
    spellcheck: z.boolean(),
    editorWidth: z.enum(["comfortable", "wide"]),
  })
  .strict();
