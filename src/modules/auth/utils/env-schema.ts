import { z } from "zod";

const postgresUrl = z
  .string()
  .url()
  .refine((value) => /^postgres(?:ql)?:\/\//.test(value), "Use a PostgreSQL connection URL");

const authOrigin = z
  .string()
  .url()
  .superRefine((value, ctx) => {
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Use an HTTP(S) origin without credentials, a path, query or fragment",
      });
    }
    if (url.protocol === "http:" && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
      ctx.addIssue({ code: "custom", message: "Use HTTPS outside localhost" });
    }
  })
  .transform((value) => new URL(value).origin);

export const runtimeEnvSchema = z.object({
  DATABASE_URL: postgresUrl,
  BETTER_AUTH_SECRET: z
    .string()
    .min(32)
    .refine((value) => !/REPLACE_WITH|CHANGE_ME/i.test(value), "Generate a random auth secret"),
  BETTER_AUTH_URL: authOrigin,
});

export type RuntimeEnv = z.infer<typeof runtimeEnvSchema>;

export function parseRuntimeEnv(input: Record<string, unknown>): RuntimeEnv {
  const result = runtimeEnvSchema.safeParse(input);
  if (!result.success) {
    // Never include environment values or connection strings in diagnostics.
    const fields = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(
      `Missing or invalid server configuration: ${fields.join(", ")}. See .env.example.`,
    );
  }
  return result.data;
}
