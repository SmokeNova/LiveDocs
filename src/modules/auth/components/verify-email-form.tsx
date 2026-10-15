"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Label } from "@/common-components/ui/label";
import { Button } from "@/common-components/ui/button";
import { LoadingSpinner } from "@/common-components/feedback/loading-spinner";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/common-components/ui/input-otp";
import { authClient } from "@/lib/auth-client";
import { EMAIL_OTP_LENGTH, EMAIL_RESEND_COOLDOWN } from "@/modules/auth/constants";
import { authEmailError } from "@/modules/auth/utils/auth-error";
import {
  clearVerification,
  pendingVerification,
  pendingVerificationSnapshot,
  rememberVerification,
  serverEmailSnapshot,
  subscribeAuthEmail,
} from "@/modules/auth/utils/verification-email";
import { AuthFrame } from "./auth-frame";
import { AuthAlert } from "./auth-alert";
import { AuthSubmit } from "./auth-submit";

/**
 * Reached only from signup, or from login with a correct password on an unverified account.
 * Both start a code first; without that context the visitor is sent back to log in.
 */
export function VerifyEmailForm({
  destination,
  sessionEmail = "",
}: {
  destination: string;
  /** An older unverified session; verification continues for that account only. */
  sessionEmail?: string;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const snapshot = useSyncExternalStore(
    subscribeAuthEmail,
    pendingVerificationSnapshot,
    serverEmailSnapshot,
  );
  const stored = useMemo(() => {
    if (snapshot === null) return undefined;
    const value = pendingVerification(snapshot);
    return value && (!sessionEmail || sessionEmail.toLowerCase() === value.email) ? value : null;
  }, [snapshot, sessionEmail]);
  const email = stored?.email ?? sessionEmail.toLowerCase();
  const [otp, setOtp] = useState("");
  const [pending, setPending] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [resendAtInput, setResendAt] = useState<number | null>(null);
  const resendAt = resendAtInput ?? stored?.resendAt ?? 0;
  const [cooldown, setCooldown] = useState(0);
  const loginPath = `/login?next=${encodeURIComponent(destination)}`;
  const missing = stored === null && !sessionEmail;

  useEffect(() => {
    if (missing) router.replace(loginPath);
  }, [missing, loginPath, router]);

  useEffect(() => {
    const tick = () => setCooldown(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  async function sendCode() {
    if (busy.current || cooldown > 0) return;
    busy.current = true;
    setPending("send");
    setError(null);
    setStatus(null);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });
      if (result.error) {
        setError(authEmailError(result.error));
        return;
      }
      const nextResend = Date.now() + EMAIL_RESEND_COOLDOWN * 1000;
      rememberVerification(email, nextResend);
      setResendAt(nextResend);
      setOtp("");
      setStatus("A new code is on its way. Check your inbox and spam folder.");
    } catch {
      setError("Connection interrupted. Check your connection and try again.");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  async function verifyCode(code: string) {
    if (busy.current) return;
    if (!new RegExp(`^\\d{${EMAIL_OTP_LENGTH}}$`).test(code)) {
      setError("Enter the six-digit code from your email.");
      return;
    }
    busy.current = true;
    setPending("verify");
    setError(null);
    setStatus(null);
    let succeeded = false;
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp: code });
      if (result.error) {
        setError(authEmailError(result.error));
        setOtp("");
        return;
      }
      // Verification signs the account in and activates any articles shared with it.
      succeeded = true;
      clearVerification();
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Connection interrupted. Check your connection and try again.");
    } finally {
      if (!succeeded) {
        busy.current = false;
        setPending(null);
      }
    }
  }

  if (stored === undefined || missing)
    return <LoadingSpinner label="Loading verification…" className="min-h-80" />;

  // An older unverified session that has not been sent a code in this tab yet.
  const requested = Boolean(stored);
  return (
    <AuthFrame
      title="Check your email"
      description={
        <p>
          {requested ? "Enter the six-digit code we sent to" : "Verify the email address for"}
          <span className="text-body-sm text-bone mt-1.5 block font-medium break-all">{email}</span>
        </p>
      }
    >
      <form
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          if (requested) void verifyCode(otp);
          else void sendCode();
        }}
        noValidate
        aria-busy={pending !== null}
        className="space-y-5"
      >
        {requested ? (
          <div className="space-y-3">
            <Label htmlFor="verification-code" className="sr-only">
              Verification code
            </Label>
            <InputOTP
              id="verification-code"
              name="otp"
              maxLength={EMAIL_OTP_LENGTH}
              pattern={REGEXP_ONLY_DIGITS}
              autoComplete="one-time-code"
              inputMode="numeric"
              value={otp}
              onChange={setOtp}
              onComplete={(code: string) => void verifyCode(code)}
              disabled={pending !== null}
              aria-describedby="verification-help"
              aria-invalid={Boolean(error)}
              containerClassName="justify-center"
            >
              <InputOTPGroup>
                {Array.from({ length: EMAIL_OTP_LENGTH }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <p id="verification-help" className="text-caption text-ash text-center">
              The code expires in 5 minutes. Only the newest code works.
            </p>
          </div>
        ) : null}
        <AuthAlert message={error} />
        {status ? (
          <p role="status" className="text-caption text-fog text-center">
            {status}
          </p>
        ) : null}
        <AuthSubmit
          pending={pending !== null}
          label={requested ? "Verify and continue" : "Send verification code"}
          pendingLabel={pending === "verify" ? "Verifying…" : "Sending code…"}
          disabled={requested && otp.length !== EMAIL_OTP_LENGTH}
        />
      </form>
      <div className="text-caption text-fog mt-6 flex flex-wrap items-center justify-center gap-x-1">
        {requested ? (
          <>
            Didn’t get it?
            <Button
              variant="link"
              className="text-caption min-h-11 px-1"
              disabled={pending !== null || cooldown > 0}
              onClick={() => void sendCode()}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </Button>
            <span aria-hidden="true" className="text-smoke">
              ·
            </span>
          </>
        ) : null}
        <Link
          href={loginPath}
          onClick={() => clearVerification()}
          className="text-signal-tint hover:text-signal-pale inline-flex min-h-11 items-center rounded-sm px-1 underline underline-offset-4"
        >
          Use a different account
        </Link>
      </div>
    </AuthFrame>
  );
}
