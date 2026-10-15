"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { authClient } from "@/lib/auth-client";
import { resetPasswordSchema } from "@/modules/auth/schemas";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/constants";
import { authEmailError } from "@/modules/auth/utils/auth-error";
import { AuthFrame } from "./auth-frame";
import { AuthAlert } from "./auth-alert";
import { AuthSubmit } from "./auth-submit";

export function ResetPasswordForm({
  token,
  invalid,
  destination,
}: {
  token: string | null;
  invalid: boolean;
  destination: string;
}) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const [expired, setExpired] = useState(invalid || !token);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // The token remains in component memory; remove it from the visible URL/history entry.
    const url = new URL(window.location.href);
    url.searchParams.delete("token");
    url.searchParams.delete("error");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !token) return;
    const data = new FormData(event.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      password: data.get("password"),
      confirmPassword: data.get("confirmPassword"),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      const field = formRef.current?.elements.namedItem(String(parsed.error.issues[0].path[0]));
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await authClient.resetPassword({ token, newPassword: parsed.data.password });
      if (result.error) {
        if (
          ["INVALID_TOKEN", "INVALID_RESET_TOKEN", "TOKEN_EXPIRED"].includes(
            result.error.code ?? "",
          )
        )
          setExpired(true);
        setError(authEmailError(result.error));
        return;
      }
      formRef.current?.reset();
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
      title={
        complete
          ? "Password updated"
          : expired
            ? "Request a new reset link"
            : "Choose a new password"
      }
      description={
        <p>
          {complete
            ? "Your password is saved and previous sessions have been signed out. Log in with your new password."
            : expired
              ? "This link is missing, invalid, or expired."
              : "Use 12–128 characters. A few memorable words work well."}
        </p>
      }
    >
      {complete ? (
        <Link
          href={`/login?next=${encodeURIComponent(destination)}`}
          className="text-signal-tint flex min-h-12 items-center justify-center rounded-lg underline underline-offset-4"
        >
          Log in
        </Link>
      ) : expired ? (
        <Link
          href={`/forgot-password?next=${encodeURIComponent(destination)}`}
          className="text-signal-tint flex min-h-12 items-center justify-center rounded-lg underline underline-offset-4"
        >
          Send a new reset link
        </Link>
      ) : (
        <form
          method="post"
          ref={formRef}
          onSubmit={submit}
          noValidate
          aria-busy={pending}
          className="space-y-5"
        >
          <AuthAlert message={error} />
          <fieldset disabled={pending} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  required
                  className="text-body h-12 pr-14"
                />
                <Button
                  type="button"
                  variant="subtle"
                  size="icon"
                  className="absolute top-1.5 right-1.5"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOffIcon aria-hidden="true" />
                  ) : (
                    <EyeIcon aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={PASSWORD_MIN_LENGTH}
                maxLength={PASSWORD_MAX_LENGTH}
                required
                className="text-body h-12"
              />
            </div>
            <AuthSubmit
              pending={pending}
              label="Set new password"
              pendingLabel="Saving password…"
            />
          </fieldset>
        </form>
      )}
    </AuthFrame>
  );
}
