import { APIError, betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/constants";
import { hashPassword, verifyPassword } from "@/modules/auth/utils/password";
import type { RuntimeEnv } from "@/modules/auth/utils/env-schema";
import * as authSchema from "@/server/db/auth-schema";
import { accountSchema } from "@/modules/account/schemas";
import { emailSchema } from "@/modules/auth/schemas";

/** Pure configuration factory shared with PostgreSQL integration tests. */
export function createAuth(
  database: Parameters<typeof drizzleAdapter>[0],
  env: Pick<RuntimeEnv, "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL">,
) {
  return betterAuth({
    appName: "LiveDocs",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(database, { provider: "pg", schema: authSchema, transaction: true }),
    trustedOrigins: [env.BETTER_AUTH_URL],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-up/email" || ctx.path === "/sign-in/email") {
          const email = emailSchema.safeParse(ctx.body?.email);
          if (!email.success)
            throw new APIError("BAD_REQUEST", {
              code: "INVALID_EMAIL",
              message: "Use a valid email address with 254 characters or fewer.",
            });
          ctx.body.email = email.data;
        }
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/update-user") return;
        if (ctx.path === "/update-user" && ctx.body?.name === undefined) return;
        const result = accountSchema.shape.name.safeParse(ctx.body?.name);
        if (!result.success)
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_NAME",
            message: "Use a name between 1 and 80 characters.",
          });
        ctx.body.name = result.data;
      }),
    },
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      requireEmailVerification: false,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      password: { hash: hashPassword, verify: verifyPassword },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
      },
    },
    advanced: {
      disableCSRFCheck: false,
      disableOriginCheck: false,
      cookiePrefix: "livedocs",
      useSecureCookies: env.BETTER_AUTH_URL.startsWith("https:"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      ipAddress: {
        ipAddressHeaders: process.env.VERCEL ? ["x-vercel-forwarded-for"] : ["x-forwarded-for"],
      },
    },
    plugins: [nextCookies()],
    telemetry: { enabled: false },
  });
}
