"use client";

import { useEffect, useMemo, useSyncExternalStore, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { Button } from "@/common-components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/common-components/ui/input-otp";
import { authClient } from "@/lib/auth-client";
import { EMAIL_OTP_LENGTH, EMAIL_RESEND_COOLDOWN } from "@/modules/auth/constants";
import { emailSchema } from "@/modules/auth/schemas";
import { authEmailError } from "@/modules/auth/utils/auth-error";
import {
  pendingVerification,
  rememberVerification,
  rememberVerifiedEmail,
  subscribeAuthEmail,
  pendingVerificationSnapshot,
  serverEmailSnapshot,
} from "@/modules/auth/utils/verification-email";
import { AuthFrame } from "./auth-frame";
import { AuthAlert } from "./auth-alert";
import { AuthSubmit } from "./auth-submit";

export function VerifyEmailForm({
  destination,
  initialEmail = "",
}: {
  destination: string;
  initialEmail?: string;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const snapshot = useSyncExternalStore(
    subscribeAuthEmail,
    pendingVerificationSnapshot,
    serverEmailSnapshot,
  );
  const stored = useMemo(() => {
    const value = pendingVerification(snapshot);
    return value && (!initialEmail || initialEmail.toLowerCase() === value.email) ? value : null;
  }, [snapshot, initialEmail]);
  const [emailInput, setEmail] = useState<string | null>(null);
  const email = emailInput ?? stored?.email ?? initialEmail;
  const [otp, setOtp] = useState("");
  const [requestedInput, setRequested] = useState<boolean | null>(null);
  const requested = requestedInput ?? (stored?.resendAt ?? 0) > 0;
  const [pending, setPending] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [resendAtInput, setResendAt] = useState<number | null>(null);
  const resendAt = resendAtInput ?? stored?.resendAt ?? 0;
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const tick = () => setCooldown(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    if (busy.current || cooldown > 0) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError("Enter a valid email address.");
      return;
    }
    busy.current = true;
    setPending("send");
    setError(null);
    setStatus(null);
    try {
      const address = parsed.data.toLowerCase();
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: address,
        type: "email-verification",
      });
      if (result.error) {
        setError(authEmailError(result.error));
        return;
      }
      const nextResend = Date.now() + EMAIL_RESEND_COOLDOWN * 1000;
      rememberVerification(address, nextResend);
      setEmail(address);
      setResendAt(nextResend);
      setRequested(true);
      setOtp("");
      setStatus(
        "If this address has a LiveDocs account, a verification code has been requested. Check your inbox and spam folder.",
      );
    } catch {
      setError("Connection interrupted. Check your connection and try again.");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    if (!new RegExp(`^\\d{${EMAIL_OTP_LENGTH}}$`).test(otp)) {
      setError("Enter the six-digit code from your email.");
      return;
    }
    busy.current = true;
    setPending("verify");
    setError(null);
    let succeeded = false;
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp });
      if (result.error) {
        setError(authEmailError(result.error));
        return;
      }
      // Keep the completed code step stable while the login route loads.
      setEmail(email);
      setRequested(true);
      rememberVerifiedEmail(email);
      succeeded = true;
      router.replace(`/login?verified=1&next=${encodeURIComponent(destination)}`);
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

  return (
    <AuthFrame
      title="Verify your email"
      description={
        <p>
          {requested ? (
            <>
              Enter the six-digit code sent to
              <span className="text-caption text-bone mt-2 block break-all">{email}</span>
            </>
          ) : (
            "Verify your email address to use your LiveDocs account."
          )}
        </p>
      }
    >
      <form
        method="post"
        onSubmit={requested ? verifyCode : sendCode}
        noValidate
        aria-busy={pending !== null}
        className="space-y-5"
      >
        <AuthAlert message={error} />
        {requested ? (
          <div className="space-y-3">
            <Label htmlFor="verification-code" className="text-caption text-bone">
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
              Expires in 5 minutes. Only the newest code works.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="verification-email">Email</Label>
            <Input
              id="verification-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={pending !== null}
              className="text-body h-12"
            />
          </div>
        )}
        {status ? (
          <p role="status" className="text-caption text-fog">
            {status}
          </p>
        ) : null}
        <AuthSubmit
          pending={pending !== null}
          label={requested ? "Verify email" : "Send verification code"}
          pendingLabel={pending === "verify" ? "Verifying…" : "Requesting code…"}
        />
      </form>
      {requested ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            variant="link"
            className="min-h-11"
            disabled={pending !== null || cooldown > 0}
            onClick={() => void sendCode()}
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </Button>
          {!initialEmail ? (
            <Button
              variant="subtle"
              className="min-h-11"
              disabled={pending !== null}
              onClick={() => {
                setRequested(false);
                setOtp("");
                setError(null);
                setStatus(null);
                setResendAt(0);
              }}
            >
              Use another email
            </Button>
          ) : null}
        </div>
      ) : null}
      <p className="text-caption text-fog mt-6 text-center">
        <Link
          href={`/login?next=${encodeURIComponent(destination)}`}
          className="text-signal-tint inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Back to log in
        </Link>
      </p>
    </AuthFrame>
  );
}
