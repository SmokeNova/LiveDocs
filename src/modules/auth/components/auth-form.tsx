"use client";

import { useSyncExternalStore, useRef, useState } from "react";
import {
  ArrowRightIcon,
  CircleAlertIcon,
  EyeIcon,
  EyeOffIcon,
  LoaderCircleIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/constants";
import { loginSchema, signupSchema } from "@/modules/auth/schemas";
import { EMAIL_RESEND_COOLDOWN } from "@/modules/auth/constants";
import { useClientReady } from "@/modules/auth/state/use-client-ready";
import {
  rememberVerification,
  clearVerifiedEmail,
  subscribeAuthEmail,
  verifiedEmailSnapshot,
  serverEmailSnapshot,
} from "@/modules/auth/utils/verification-email";

type AuthField = "name" | "email" | "password";

function errorMessage(error: { code?: string; status?: number }, signup: boolean) {
  if (error.code === "AUTH_EMAIL_NOT_CONFIGURED")
    return "Account emails are not configured yet. Please try again later.";
  if (error.status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD")
    return "The email or password is incorrect. Check your details and try again.";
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
  return signup
    ? "Account creation is temporarily unavailable. Please try again later."
    : "Sign-in is temporarily unavailable. Please try again later.";
}

const fieldClassName =
  "text-body h-12 rounded-lg border-graphite-strong bg-carbon px-3.5 caret-signal transition-[background-color,border-color,box-shadow] focus-visible:bg-obsidian motion-reduce:transition-none";

export function AuthForm({
  mode,
  destination,
  verified = false,
}: {
  mode: "login" | "signup";
  destination: string;
  verified?: boolean;
}) {
  const signup = mode === "signup";
  const ready = useClientReady();
  const router = useRouter();
  const pendingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const verifiedEmail = useSyncExternalStore(
    subscribeAuthEmail,
    verifiedEmailSnapshot,
    serverEmailSnapshot,
  );
  const [emailInput, setEmailValue] = useState<string | null>(null);
  const emailValue = emailInput ?? (!signup && verified ? verifiedEmail : "");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AuthField, string>>>({});
  const alternate = `${signup ? "/login" : "/signup"}?next=${encodeURIComponent(destination)}`;

  function clearFieldError(field: AuthField) {
    if (fieldErrors[field]) setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function reportError(message: string) {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const data = new FormData(event.currentTarget);
    const values = {
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
      name: String(data.get("name") ?? ""),
    };
    const validation = (signup ? signupSchema : loginSchema).safeParse(values);
    setError(null);
    if (!validation.success) {
      const errors: Partial<Record<AuthField, string>> = {};
      for (const issue of validation.error.issues) {
        const field = issue.path[0] as AuthField;
        errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      const firstField = (["name", "email", "password"] as const).find((field) => errors[field]);
      requestAnimationFrame(() => {
        const input = formRef.current?.elements.namedItem(firstField ?? "email");
        if (input instanceof HTMLElement) input.focus();
      });
      return;
    }
    setFieldErrors({});
    pendingRef.current = true;
    setPending(true);
    let succeeded = false;
    try {
      const { email, password } = validation.data;
      const result = signup
        ? await authClient.signUp.email({
            email,
            password,
            name: values.name.trim(),
            callbackURL: new URL(destination, window.location.origin).href,
          })
        : await authClient.signIn.email({ email, password, rememberMe: true });
      if (result.error) {
        if (!signup && result.error.code === "EMAIL_NOT_VERIFIED") {
          // The password was accepted, but no session is issued until verification.
          rememberVerification(email.toLowerCase(), 0);
          succeeded = true;
          router.replace(`/verify-email?next=${encodeURIComponent(destination)}`);
          return;
        }
        reportError(errorMessage(result.error, signup));
        return;
      }
      succeeded = true;
      clearVerifiedEmail();
      if (signup)
        rememberVerification(email.toLowerCase(), Date.now() + EMAIL_RESEND_COOLDOWN * 1000);
      router.replace(
        signup ? `/verify-email?next=${encodeURIComponent(destination)}` : destination,
      );
      router.refresh();
    } catch {
      reportError("Connection interrupted. Check your internet connection and try again.");
    } finally {
      // Keep successful submissions locked while navigation completes.
      if (!succeeded) {
        pendingRef.current = false;
        setPending(false);
      }
    }
  }

  return (
    <section className="w-full max-w-sm" aria-labelledby="auth-title">
      <div className="text-center">
        <BrandMark size="auth" className="mb-5 justify-center" />
        <h1 id="auth-title" className="text-heading-xl text-paper font-medium text-balance">
          {signup ? "Your next draft starts here." : "Welcome back."}
        </h1>
        <p className="text-body-sm text-fog mt-3 text-pretty">
          {signup
            ? "Create your account, then verify your email."
            : verified
              ? "Your email is verified. Log in to your workspace."
              : "Log in to your LiveDocs workspace."}
        </p>
      </div>

      <form
        method="post"
        ref={formRef}
        onSubmit={submit}
        noValidate
        className="mt-8"
        aria-busy={pending}
      >
        <fieldset disabled={pending} className="space-y-5">
          {signup ? (
            <div className="space-y-2">
              <Label htmlFor="auth-name" className="text-caption text-bone">
                Full name
              </Label>
              <Input
                id="auth-name"
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                placeholder="Your name"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                onChange={() => clearFieldError("name")}
                className={fieldClassName}
              />
              {fieldErrors.name ? (
                <p id="name-error" className="text-caption text-danger">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="auth-email" className="text-caption text-bone">
              Email
            </Label>
            <Input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={254}
              value={emailValue}
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              onChange={(event) => {
                setEmailValue(event.target.value);
                clearFieldError("email");
              }}
              className={fieldClassName}
            />
            {fieldErrors.email ? (
              <p id="email-error" className="text-caption text-danger">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="auth-password" className="text-caption text-bone">
              Password
            </Label>
            <div className="relative">
              <Input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={signup ? PASSWORD_MIN_LENGTH : undefined}
                maxLength={PASSWORD_MAX_LENGTH}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  [signup ? "password-help" : "", fieldErrors.password ? "password-error" : ""]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                onChange={() => clearFieldError("password")}
                className={cn(fieldClassName, "pr-14")}
              />
              <Button
                type="button"
                variant="subtle"
                size="icon"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute top-0.5 right-0.5 size-11 rounded-md motion-reduce:transition-none"
              >
                {showPassword ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
              </Button>
            </div>
            {signup ? (
              <p id="password-help" className="text-caption text-ash">
                12–128 characters. A few memorable words work well.
              </p>
            ) : null}
            {fieldErrors.password ? (
              <p id="password-error" className="text-caption text-danger">
                {fieldErrors.password}
              </p>
            ) : null}
            {!signup ? (
              <Link
                href={`/forgot-password?next=${encodeURIComponent(destination)}`}
                className="text-caption text-signal-tint inline-flex min-h-11 items-center rounded-sm underline underline-offset-4"
                tabIndex={pending ? -1 : undefined}
                aria-disabled={pending || undefined}
                onClick={(event) => {
                  if (pendingRef.current) event.preventDefault();
                }}
              >
                Forgot password?
              </Link>
            ) : null}
          </div>

          {error ? (
            <div
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="border-danger/30 bg-danger/8 text-bone flex items-start gap-3 rounded-lg border p-3.5"
            >
              <CircleAlertIcon aria-hidden="true" className="text-danger mt-0.5 size-4 shrink-0" />
              <p className="text-caption">{error}</p>
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="group text-body-sm enabled:hover:shadow-auth-action-hover relative mt-2 h-12 w-full overflow-hidden duration-(--duration-base) motion-reduce:transition-none"
            disabled={!ready || pending}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-transparent via-white/20 to-transparent opacity-0 transition-opacity duration-(--duration-base) group-enabled:group-hover:opacity-100 motion-reduce:transition-none"
            />
            {pending ? (
              <LoaderCircleIcon aria-hidden="true" className="size-4 motion-safe:animate-spin" />
            ) : null}
            <span className="relative">
              {pending
                ? signup
                  ? "Creating your account…"
                  : "Logging in…"
                : signup
                  ? "Create account"
                  : "Log in"}
            </span>
            {!pending ? (
              <ArrowRightIcon
                aria-hidden="true"
                className="size-4 transition-transform duration-(--duration-base) motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            ) : null}
          </Button>
        </fieldset>
      </form>

      <p className="text-caption text-fog mt-7 flex flex-wrap items-center justify-center gap-x-1">
        {signup ? "Already have an account?" : "New to LiveDocs?"}
        <Link
          href={alternate}
          aria-disabled={pending || undefined}
          tabIndex={pending ? -1 : undefined}
          onClick={(event) => {
            if (pendingRef.current) event.preventDefault();
          }}
          className="text-signal-tint hover:text-signal-pale decoration-signal/40 hover:decoration-signal inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 transition-[color,text-decoration-color] duration-(--duration-fast) aria-disabled:pointer-events-none aria-disabled:opacity-50 motion-reduce:transition-none"
        >
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
      {!signup ? (
        <p className="text-caption text-fog text-center">
          <Link
            href={`/verify-email?next=${encodeURIComponent(destination)}`}
            className="text-signal-tint inline-flex min-h-11 items-center rounded-sm underline underline-offset-4"
          >
            Need to verify your email?
          </Link>
        </p>
      ) : null}
    </section>
  );
}
