import { z } from "zod";

import { accountSchema } from "@/modules/account/schemas";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/constants";

export const emailSchema = z
  .string()
  .trim()
  .max(254, "Use an email address with 254 characters or fewer.")
  .pipe(z.email("Enter a valid email address."));

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(PASSWORD_MAX_LENGTH, `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`),
});

export const signupSchema = loginSchema.extend({
  name: accountSchema.shape.name,
  password: loginSchema.shape.password.min(
    PASSWORD_MIN_LENGTH,
    `Use at least ${PASSWORD_MIN_LENGTH} characters. Try a few memorable words.`,
  ),
});

export const resetPasswordSchema = z
  .object({
    password: signupSchema.shape.password,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  });
