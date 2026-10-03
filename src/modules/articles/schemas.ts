import { z } from "zod";

export const articleIdSchema = z.uuid();
export const articleTitleSchema = z
  .string()
  .trim()
  .min(1, "Give your article a title.")
  .max(200, "Keep the title under 201 characters.");
export const articleListSchema = z.object({
  scope: z.enum(["all", "mine", "shared"]).default("all"),
  q: z.string().trim().max(200).default(""),
  sort: z.enum(["updated", "created", "title"]).default("updated"),
  direction: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce
    .number()
    .pipe(z.union([z.literal(10), z.literal(25), z.literal(50)]))
    .default(10),
});
export const createArticleSchema = z
  .object({ title: articleTitleSchema.default("Untitled") })
  .strict();
export const updateArticleSchema = z
  .object({
    revision: z.number().int().positive(),
    title: articleTitleSchema.optional(),
    content: z.unknown().optional(),
  })
  .strict()
  .refine(
    (input) => input.title !== undefined || input.content !== undefined,
    "Supply a title or document to update.",
  );
