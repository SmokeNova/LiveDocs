import { APIError, betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { and, eq, like } from "drizzle-orm";

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  EMAIL_OTP_LENGTH,
  EMAIL_OTP_EXPIRES_IN,
  EMAIL_OTP_ALLOWED_ATTEMPTS,
  PASSWORD_RESET_EXPIRES_IN,
} from "@/modules/auth/constants";
import { hashPassword, verifyPassword } from "@/modules/auth/utils/password";
import type { RuntimeEnv } from "@/modules/auth/utils/env-schema";
import * as authSchema from "@/server/db/auth-schema";
import { accountSchema } from "@/modules/account/schemas";
import { emailSchema } from "@/modules/auth/schemas";
import { safeReturnPath } from "@/modules/auth/utils/return-path";
import type { AuthEmailSender } from "@/modules/auth/types";
import { authLogger } from "@/modules/auth/utils/auth-logger";

/** Pure configuration factory shared with PostgreSQL integration tests. */
export function createAuth(
  database: Parameters<typeof drizzleAdapter>[0],
  env: Pick<RuntimeEnv, "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL">,
  mail?: AuthEmailSender,
  backgroundTask?: (promise: Promise<unknown>) => void,
  /** Runs inside the verification request, before its session is issued. */
  onEmailVerified?: (userId: string) => Promise<unknown>,
  /** Removes the account's data once its password is confirmed, before the user row goes. */
  onDeleteUser?: (userId: string) => Promise<unknown>,
) {
  function requireMail() {
    if (!mail)
      throw new APIError("SERVICE_UNAVAILABLE", {
        code: "AUTH_EMAIL_NOT_CONFIGURED",
        message: "Account emails are not configured yet. Please try again later.",
      });
    return mail;
  }
  return betterAuth({
    appName: "LiveDocs",
    logger: authLogger,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(database, { provider: "pg", schema: authSchema, transaction: true }),
    trustedOrigins: [env.BETTER_AUTH_URL],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (
          ctx.request?.method === "POST" &&
          ctx.request.headers.get("origin") !== env.BETTER_AUTH_URL
        ) {
          throw new APIError("FORBIDDEN", {
            code: "INVALID_ORIGIN",
            message: "Use your LiveDocs application to submit this request.",
          });
        }
        const disabledPaths = [
          "/sign-in/email-otp",
          "/email-otp/request-password-reset",
          "/email-otp/reset-password",
          "/forget-password/email-otp",
          "/email-otp/request-email-change",
          "/email-otp/change-email",
          "/email-otp/check-verification-otp",
          "/send-verification-email",
          "/verify-email",
          // Deletion is confirmed with the password in the request, never by an emailed link.
          "/delete-user/callback",
        ];
        if (disabledPaths.includes(ctx.path))
          throw new APIError("NOT_FOUND", {
            code: "AUTH_FLOW_UNAVAILABLE",
            message: "This authentication flow is unavailable.",
          });
        if (
          ctx.path === "/email-otp/send-verification-otp" &&
          ctx.body?.type !== "email-verification"
        )
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_OTP_TYPE",
            message: "Use email verification codes only.",
          });
        if (
          [
            "/sign-up/email",
            "/sign-in/email",
            "/email-otp/send-verification-otp",
            "/email-otp/verify-email",
            "/request-password-reset",
          ].includes(ctx.path)
        ) {
          const email = emailSchema.safeParse(ctx.body?.email);
          if (!email.success)
            throw new APIError("BAD_REQUEST", {
              code: "INVALID_EMAIL",
              message: "Use a valid email address with 254 characters or fewer.",
            });
          ctx.body.email = email.data.toLowerCase();
        }
        if (ctx.path === "/request-password-reset") {
          let destination = "/articles";
          if (ctx.body?.redirectTo) {
            let callback: URL;
            try {
              callback = new URL(ctx.body.redirectTo);
            } catch {
              throw new APIError("BAD_REQUEST", {
                code: "INVALID_CALLBACK",
                message: "Use the LiveDocs password reset page.",
              });
            }
            if (callback.origin !== env.BETTER_AUTH_URL || callback.pathname !== "/reset-password")
              throw new APIError("BAD_REQUEST", {
                code: "INVALID_CALLBACK",
                message: "Use the LiveDocs password reset page.",
              });
            destination = safeReturnPath(callback.searchParams.get("next"));
          }
          const callback = new URL("/reset-password", env.BETTER_AUTH_URL);
          callback.searchParams.set("next", destination);
          ctx.body.redirectTo = callback.href;
        }
        // Photos are shown to other people, so they're set only through /api/account/photo, which
        // accepts nothing but an upload in the person's own folder.
        if (
          (ctx.path === "/sign-up/email" || ctx.path === "/update-user") &&
          ctx.body?.image !== undefined
        )
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_PHOTO",
            message: "Change your photo from LiveDocs settings.",
          });
        // Better Auth answers a duplicate sign-up with a fake success when verification is required,
        // which sent people to a code that never arrives. Saying so plainly is worth revealing that
        // the email has an account; sign-up's 3-a-minute limit keeps probing slow. An unverified
        // owner logs in instead, which continues verification.
        if (
          ctx.path === "/sign-up/email" &&
          (await ctx.context.internalAdapter.findUserByEmail(ctx.body.email))
        )
          throw new APIError("UNPROCESSABLE_ENTITY", {
            code: "USER_ALREADY_EXISTS",
            message: "An account with this email already exists. Log in instead.",
          });
        if (
          [
            "/sign-up/email",
            "/email-otp/send-verification-otp",
            "/request-password-reset",
          ].includes(ctx.path)
        ) {
          await requireMail().reserveRequest(
            ctx.path === "/request-password-reset" ? "password_reset" : "verification_otp",
            ctx.body.email,
          );
        }
        if (ctx.path === "/delete-user") {
          // Better Auth would otherwise accept a recent session alone.
          if (typeof ctx.body?.password !== "string" || !ctx.body.password)
            throw new APIError("BAD_REQUEST", {
              code: "PASSWORD_REQUIRED",
              message: "Enter your password to delete your account.",
            });
          if (ctx.body.token !== undefined || ctx.body.callbackURL !== undefined)
            throw new APIError("BAD_REQUEST", {
              code: "INVALID_DELETE_REQUEST",
              message: "Confirm with your password to delete your account.",
            });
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
      after: createAuthMiddleware(async (ctx) => {
        // Better Auth refuses a code only on the try after the last allowed one, so the last wrong
        // try still read "invalid". Say it's used up as soon as the attempts run out.
        if (ctx.path !== "/email-otp/verify-email") return;
        const returned = ctx.context.returned;
        if (!(returned instanceof APIError) || returned.body?.code !== "INVALID_OTP") return;
        const stored = await ctx.context.internalAdapter.findVerificationValue(
          `email-verification-otp-${String(ctx.body?.email ?? "")}`,
        );
        const attempts = Number(stored?.value.split(":").at(-1) || 0);
        if (stored && attempts >= EMAIL_OTP_ALLOWED_ATTEMPTS)
          throw new APIError("FORBIDDEN", {
            code: "TOO_MANY_ATTEMPTS",
            message: "Too many incorrect attempts. Request a new verification code.",
          });
      }),
    },
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      password: { hash: hashPassword, verify: verifyPassword },
      resetPasswordTokenExpiresIn: PASSWORD_RESET_EXPIRES_IN,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => requireMail().sendPasswordReset(user.email, url),
      onPasswordReset: async ({ user }) => {
        try {
          await database
            .delete(authSchema.verification)
            .where(
              and(
                eq(authSchema.verification.value, user.id),
                like(authSchema.verification.identifier, "reset-password:%"),
              ),
            );
        } catch {
          // Let Better Auth reach its session revocation even if extra token cleanup fails.
          console.error(
            "Previous password reset links could not be invalidated. Check database connectivity.",
          );
        }
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      // The OTP proves mailbox control for an account whose password was just chosen.
      autoSignInAfterVerification: true,
      afterEmailVerification: async (verifiedUser) => {
        try {
          await onEmailVerified?.(verifiedUser.id);
        } catch {
          // Verification must still succeed; the owner can resend a pending invitation.
          console.error("Pending invitations could not be activated after email verification.");
        }
      },
    },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async (deleted) => {
          try {
            await onDeleteUser?.(deleted.id);
          } catch {
            // The data is removed in one transaction, so a failure there leaves everything.
            console.error("Account deletion failed before the user was removed. Nothing changed.");
            throw new APIError("SERVICE_UNAVAILABLE", {
              code: "ACCOUNT_DELETION_FAILED",
              message:
                "Your account couldn’t be deleted right now. Nothing was removed. Try again.",
            });
          }
        },
      },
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
        "/request-password-reset": { window: 60, max: 3 },
        "/reset-password": { window: 60, max: 5 },
        "/email-otp/send-verification-otp": { window: 60, max: 3 },
        "/email-otp/verify-email": { window: 60, max: 5 },
        "/delete-user": { window: 60, max: 5 },
        "/change-password": { window: 60, max: 5 },
      },
    },
    advanced: {
      disableCSRFCheck: false,
      disableOriginCheck: false,
      cookiePrefix: "livedocs",
      useSecureCookies: env.BETTER_AUTH_URL.startsWith("https:"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      ...(backgroundTask ? { backgroundTasks: { handler: backgroundTask } } : {}),
      ipAddress: {
        ipAddressHeaders: process.env.VERCEL ? ["x-vercel-forwarded-for"] : ["x-forwarded-for"],
      },
    },
    plugins: [
      emailOTP({
        overrideDefaultEmailVerification: true,
        disableSignUp: true,
        otpLength: EMAIL_OTP_LENGTH,
        expiresIn: EMAIL_OTP_EXPIRES_IN,
        allowedAttempts: EMAIL_OTP_ALLOWED_ATTEMPTS,
        storeOTP: "hashed",
        resendStrategy: "rotate",
        sendVerificationOTP: ({ email, otp, type }) => {
          if (type !== "email-verification")
            throw new APIError("BAD_REQUEST", {
              code: "INVALID_OTP_TYPE",
              message: "Use email verification codes only.",
            });
          return requireMail().sendVerificationOtp(email, otp);
        },
      }),
      nextCookies(),
    ],
    telemetry: { enabled: false },
  });
}
