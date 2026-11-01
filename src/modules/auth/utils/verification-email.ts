const PENDING_KEY = "livedocs:auth:verification:v1";
const STORAGE_EVENT = "livedocs:auth-email-change";

/**
 * The verification step only exists right after signup, or after a correct password for an
 * unverified account. Session storage carries that address to /verify-email; nothing else does.
 */
export function subscribeAuthEmail(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(STORAGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(STORAGE_EVENT, listener);
  };
}

export function pendingVerificationSnapshot() {
  try {
    return sessionStorage.getItem(PENDING_KEY) ?? "";
  } catch {
    return "";
  }
}

/** `null` on the server, so the page can wait for the client before deciding to redirect. */
export const serverEmailSnapshot = () => null;

export function pendingVerification(snapshot: string): { email: string; resendAt: number } | null {
  try {
    const value = JSON.parse(snapshot || "null");
    if (
      typeof value?.email === "string" &&
      typeof value.resendAt === "number" &&
      Number.isFinite(value.resendAt)
    )
      return value;
  } catch {
    /* Storage is optional; without it the user logs in again to restart verification. */
  }
  return null;
}

export function rememberVerification(email: string, resendAt: number) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email, resendAt }));
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    /* Never store a password, token, or OTP. */
  }
}

export function clearVerification() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Storage is only a convenience.
  }
}

const LOGIN_EMAIL_KEY = "livedocs:auth:login-email:v1";

/** Carries the address from "An account with this email already exists" to the login form. */
export function rememberLoginEmail(email: string) {
  try {
    sessionStorage.setItem(LOGIN_EMAIL_KEY, email);
  } catch {
    // Storage is only a convenience; the person types the address again.
  }
}

/**
 * Read in the login form's first render. "Log in instead" is a client-side navigation, so that
 * render happens in the browser and never has to match server HTML; it's cleared once shown.
 */
export function loginEmailHandoff() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(LOGIN_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearLoginEmail() {
  try {
    sessionStorage.removeItem(LOGIN_EMAIL_KEY);
  } catch {
    // Storage is only a convenience.
  }
}
