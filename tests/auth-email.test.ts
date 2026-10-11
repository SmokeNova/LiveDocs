import { describe, expect, it } from "vitest";
import { passwordResetEmail, verificationOtpEmail } from "@/modules/auth/data/auth-email-template";
import { parseAuthEmailEnv } from "@/modules/auth/utils/email-env-schema";
import { resetPasswordSchema } from "@/modules/auth/schemas";
import { pendingVerification } from "@/modules/auth/utils/verification-email";

describe("account email and recovery boundaries", () => {
  it("validates sender configuration without disclosing API keys", () => {
    const secret = "re_a-test-only-sending-key";
    expect(
      parseAuthEmailEnv({
        RESEND_API_KEY: secret,
        AUTH_EMAIL_FROM: "no-reply@livedocs.maazimran.dev",
      }).AUTH_EMAIL_FROM,
    ).toBe("no-reply@livedocs.maazimran.dev");
    expect(() =>
      parseAuthEmailEnv({ RESEND_API_KEY: secret, AUTH_EMAIL_FROM: "invalid" }),
    ).not.toThrow(secret);
    expect(() => parseAuthEmailEnv({ RESEND_API_KEY: "", AUTH_EMAIL_FROM: "invalid" })).toThrow(
      "RESEND_API_KEY",
    );
  });
  it("renders OTP text/HTML without putting the code in the subject or allowing markup injection", () => {
    const email = verificationOtpEmail("123456", "https://livedocs.example");
    expect(email.text).toContain("123456");
    expect(email.subject).not.toContain("123456");
    expect(email.html).toContain("https://livedocs.example/brand/livedocs-logo.png");
    expect(
      verificationOtpEmail('<script>alert("x")</script>', "https://livedocs.example").html,
    ).not.toContain("<script>");
  });
  it("escapes reset link HTML and includes the 30-minute policy in both versions", () => {
    const email = passwordResetEmail(
      'https://livedocs.example/reset-password?token=test&next="bad"',
      "https://livedocs.example",
    );
    expect(email.html).toContain("&amp;next=&quot;bad&quot;");
    expect(email.text).toContain("30 minutes");
    expect(email.html).toContain("30 minutes");
  });
  it("requires matching passwords and preserves intentional password whitespace", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "a long passphrase", confirmPassword: "different" })
        .success,
    ).toBe(false);
    const password = "  a long passphrase  ";
    expect(resetPasswordSchema.parse({ password, confirmPassword: password }).password).toBe(
      password,
    );
  });
  it("ignores malformed stored verification state", () => {
    for (const value of [
      "",
      "malformed",
      "null",
      '{"email":123,"resendAt":1}',
      '{"email":"a@example.com","resendAt":"1"}',
    ])
      expect(pendingVerification(value)).toBeNull();
    expect(pendingVerification('{"email":"a@example.com","resendAt":100}')).toEqual({
      email: "a@example.com",
      resendAt: 100,
    });
  });
});
