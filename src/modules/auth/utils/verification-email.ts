const PENDING_KEY = "livedocs:auth:verification:v1";
const VERIFIED_KEY = "livedocs:auth:verified-email:v1";
const STORAGE_EVENT = "livedocs:auth-email-change";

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

export function verifiedEmailSnapshot() {
  try {
    return sessionStorage.getItem(VERIFIED_KEY) ?? "";
  } catch {
    return "";
  }
}

export const serverEmailSnapshot = () => "";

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
    /* Storage is optional; the verification page can ask for the address. */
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

export function rememberVerifiedEmail(email: string) {
  try {
    sessionStorage.removeItem(PENDING_KEY);
    sessionStorage.setItem(VERIFIED_KEY, email);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    /* Successful verification does not depend on browser storage. */
  }
}

export function clearVerifiedEmail() {
  try {
    sessionStorage.removeItem(VERIFIED_KEY);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Storage is only a convenience.
  }
}
