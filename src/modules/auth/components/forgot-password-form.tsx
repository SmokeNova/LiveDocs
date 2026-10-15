"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { authClient } from "@/lib/auth-client";
import { emailSchema } from "@/modules/auth/schemas";
import { authEmailError } from "@/modules/auth/utils/auth-error";
import { AuthFrame } from "./auth-frame";
import { AuthAlert } from "./auth-alert";
import { AuthSubmit } from "./auth-submit";

export function ForgotPasswordForm({ destination }: { destination: string }) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError("Enter a valid email address.");
      return;
    }
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const callback = new URL("/reset-password", window.location.origin);
      callback.searchParams.set("next", destination);
      const result = await authClient.requestPasswordReset({
        email: parsed.data.toLowerCase(),
        redirectTo: callback.href,
      });
      if (result.error) {
        setError(authEmailError(result.error));
        return;
      }
      setComplete(true);
    } catch {
      setError("Connection interrupted. Check your connection and try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <AuthFrame
      title={complete ? "Check your inbox" : "Forgot your password?"}
      description={
        <p>
          {complete
            ? "If that email has a LiveDocs account, a password reset link has been requested."
            : "Enter your email and we’ll send a link to choose a new password."}
        </p>
      }
    >
      {complete ? (
        <div role="status" className="text-body-sm text-fog space-y-3 text-center">
          <p>Check your spam folder too. The link expires in 30 minutes and can be used once.</p>
          <button
            type="button"
            onClick={() => {
              setComplete(false);
              setError(null);
            }}
            className="text-signal-tint min-h-11 rounded-sm underline underline-offset-4"
          >
            Try another email or request again
          </button>
        </div>
      ) : (
        <form method="post" onSubmit={submit} noValidate aria-busy={pending} className="space-y-5">
          <AuthAlert message={error} />
          <div className="space-y-2">
            <Label htmlFor="recovery-email">Email</Label>
            <Input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={pending}
              aria-invalid={Boolean(error)}
              className="text-body h-12"
            />
          </div>
          <AuthSubmit pending={pending} label="Send reset link" pendingLabel="Requesting link…" />
        </form>
      )}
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
