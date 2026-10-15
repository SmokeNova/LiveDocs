import { z } from "zod";

const authEmailEnvSchema = z.object({
  RESEND_API_KEY: z
    .string()
    .trim()
    .startsWith("re_")
    .refine((value) => !/REPLACE|YOUR_KEY/i.test(value)),
  AUTH_EMAIL_FROM: z.email(),
});

export function parseAuthEmailEnv(input: Record<string, unknown>) {
  const result = authEmailEnvSchema.safeParse(input);
  if (!result.success) {
    // Do not include configuration values in diagnostics.
    throw new Error("Configure RESEND_API_KEY and AUTH_EMAIL_FROM. See docs/EMAIL_SETUP.md.");
  }
  return result.data;
}
