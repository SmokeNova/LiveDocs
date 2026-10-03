"use client";

import { useRef, useState } from "react";
import { ArrowRightIcon, EyeIcon, EyeOffIcon, LoaderCircleIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/constants";

function errorMessage(error: { code?: string; status?: number }, signup: boolean) {
  if (error.status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD")
    return "The email or password is incorrect. Please try again.";
  if (
    error.code === "USER_ALREADY_EXISTS" ||
    error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
  )
    return "An account with this email already exists. Log in instead.";
  if (error.code === "PASSWORD_TOO_SHORT")
    return `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`;
  if (error.code === "PASSWORD_TOO_LONG")
    return `Use ${PASSWORD_MAX_LENGTH} characters or fewer for your password.`;
  if (error.code === "INVALID_EMAIL") return "Enter a valid email address.";
  if (error.code === "INVALID_NAME") return "Use a name between 1 and 80 characters.";
  if (error.status && error.status < 500)
    return signup
      ? "Your account could not be created. Check your details and try again."
      : "You could not be signed in. Please try again.";
  return "Sign-in is temporarily unavailable. Please try again later.";
}

export function AuthForm({ mode, destination }: { mode: "login" | "signup"; destination: string }) {
  const signup = mode === "signup";
  const router = useRouter();
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const alternate = `${signup ? "/login" : "/signup"}?next=${encodeURIComponent(destination)}`;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();
    const validation = z
      .object({
        email: z.email("Enter a valid email address").max(254),
        password: z
          .string()
          .min(signup ? PASSWORD_MIN_LENGTH : 1)
          .max(PASSWORD_MAX_LENGTH),
        name: signup ? z.string().min(1, "Enter your name").max(80) : z.string(),
      })
      .safeParse({ email, password, name });
    if (!validation.success) {
      setError("Check your details and the password length, then try again.");
      return;
    }
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const result = signup
        ? await authClient.signUp.email({
            ...validation.data,
            callbackURL: new URL(destination, window.location.origin).href,
          })
        : await authClient.signIn.email({ email, password, rememberMe: true });
      if (result.error) {
        setError(errorMessage(result.error, signup));
        return;
      }
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Connection interrupted. Check your internet connection and try again.");
    } finally {
      pendingRef.current = false;
      setPending(false);
      requestAnimationFrame(() => errorRef.current?.focus());
    }
  }

  return (
    <section className="w-full max-w-sm" aria-labelledby="auth-title">
      <h1 id="auth-title" className="text-heading-xl text-paper font-normal">
        {signup ? "Your next draft starts here." : "Welcome back."}
      </h1>
      <p className="text-body-sm text-fog mt-3">
        {signup ? "Create your LiveDocs account." : "Log in to your LiveDocs workspace."}
      </p>

      <form onSubmit={submit} className="mt-8" aria-busy={pending}>
        <fieldset disabled={pending} className="space-y-5">
          {signup ? (
            <div className="space-y-2">
              <Label htmlFor="auth-name">Full name</Label>
              <Input
                id="auth-name"
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                placeholder="Your name"
                className="text-ui h-11"
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={254}
              placeholder="you@example.com"
              className="text-ui h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="auth-password">Password</Label>
            <div className="relative">
              <Input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={signup ? PASSWORD_MIN_LENGTH : undefined}
                maxLength={PASSWORD_MAX_LENGTH}
                aria-describedby={signup ? "password-help" : undefined}
                className="text-ui h-11 pr-12"
              />
              <Button
                type="button"
                variant="subtle"
                size="icon"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute top-0 right-0 size-11"
              >
                {showPassword ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
              </Button>
            </div>
            {signup ? (
              <p id="password-help" className="text-meta text-ash">
                12–128 characters. A few memorable words work well.
              </p>
            ) : null}
          </div>

          {error ? (
            <p
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="text-caption text-bone border-danger/40 rounded-lg border p-3"
            >
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="mt-2 h-11 w-full"
            disabled={pending}
          >
            {pending ? (
              <LoaderCircleIcon aria-hidden="true" className="motion-safe:animate-spin" />
            ) : null}
            {pending
              ? signup
                ? "Creating your account…"
                : "Logging in…"
              : signup
                ? "Create account"
                : "Log in"}
            {!pending ? <ArrowRightIcon aria-hidden="true" /> : null}
          </Button>
        </fieldset>
      </form>

      <p className="text-caption text-fog mt-6 text-center">
        {signup ? "Already have an account?" : "New to LiveDocs?"}{" "}
        <Link
          href={alternate}
          className="text-signal-tint hover:text-signal-pale underline underline-offset-4"
        >
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
