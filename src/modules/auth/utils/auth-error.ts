export function authEmailError(error: { code?: string; status?: number }) {
  if (error.code === "AUTH_EMAIL_NOT_CONFIGURED")
    return "Account emails are not configured yet. Please try again later.";
  if (error.status === 429)
    return "Too many requests. Wait a minute before trying again. If this continues, try again later.";
  if (error.code === "TOO_MANY_ATTEMPTS")
    return "Too many incorrect attempts, so this code no longer works. Request a new code below.";
  if (["INVALID_OTP", "OTP_EXPIRED"].includes(error.code ?? ""))
    return "That code is invalid or has expired. Use the newest code, or request another.";
  if (["INVALID_TOKEN", "INVALID_RESET_TOKEN", "TOKEN_EXPIRED"].includes(error.code ?? ""))
    return "This reset link is invalid or has expired. Request a new one.";
  return "This request could not be completed. Please try again.";
}
