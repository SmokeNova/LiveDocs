export type AuthEmailKind = "verification_otp" | "password_reset";

export type AuthEmailSender = {
  reserveRequest: (kind: AuthEmailKind, email: string) => Promise<void>;
  sendVerificationOtp: (email: string, otp: string) => Promise<void>;
  sendPasswordReset: (email: string, url: string) => Promise<void>;
};
