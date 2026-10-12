import { z } from "zod";
import { emailSchema } from "@/modules/auth/schemas";
export const sharingRevisionSchema = z.object({ revision: z.number().int().positive() }).strict();
export const inviteSchema = sharingRevisionSchema.extend({
  email: emailSchema.transform((v) => v.trim().toLowerCase()),
  role: z.enum(["Viewer", "Editor"]),
});
export const roleSchema = sharingRevisionSchema.extend({ role: z.enum(["Viewer", "Editor"]) });
export const policySchema = sharingRevisionSchema
  .extend({
    publicViewEnabled: z.boolean().optional(),
    allowViewerDownloads: z.boolean().optional(),
  })
  .refine(
    (v) => v.publicViewEnabled !== undefined || v.allowViewerDownloads !== undefined,
    "Choose a sharing setting.",
  );
