"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  EMAIL_RESEND_COOLDOWN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/modules/auth/constants";
import { loginSchema, signupSchema } from "@/modules/auth/schemas";
import { authEmailError } from "@/modules/auth/utils/auth-error";
import {
  clearLoginEmail,
  loginEmailHandoff,
  rememberLoginEmail,
  rememberVerification,
} from "@/modules/auth/utils/verification-email";
import { AuthAlert } from "./auth-alert";
import { AuthFrame } from "./auth-frame";
import { AuthSubmit } from "./auth-submit";

type AuthField = "name" | "email" | "password";

const accountExists = (error: { code?: string }) =>
  error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL";

function errorMessage(error: { code?: string; status?: number }, signup: boolean) {
  if (error.code === "AUTH_EMAIL_NOT_CONFIGURED")
    return "Account emails are not configured yet. Please try again later.";
  if (error.status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD")
    return "The email or password is incorrect. Check your details and try again.";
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
const linkClassName =
  "text-signal-tint hover:text-signal-pale decoration-signal/40 hover:decoration-signal inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 transition-[color,text-decoration-color] duration-(--duration-fast) aria-disabled:pointer-events-none aria-disabled:opacity-50 motion-reduce:transition-none";

export function AuthForm({
  mode,
  destination,
  initialEmail = "",
  notice,
  alternateQuery,
}: {
  mode: "login" | "signup";
  destination: string;
  /** Prefilled from an invitation; the recipient can still change it. */
  initialEmail?: string;
  /** Context shown above the form, such as who shared an article. */
  notice?: ReactNode;
  /** Query string carried to the other auth page instead of only `next`. */
  alternateQuery?: string;
}) {
  const signup = mode === "signup";
  const router = useRouter();
  const pendingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(() => initialEmail || (signup ? "" : loginEmailHandoff()));
  useEffect(() => {
    if (!signup) clearLoginEmail();
  }, [signup]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AuthField, string>>>({});
  // Sign-up only: the email already has an account, so the field offers logging in instead.
  const [existingEmail, setExistingEmail] = useState(false);
  // The field sits in a fieldset disabled while submitting, so it's focused once that ends.
  const focusEmail = useRef(false);
  useEffect(() => {
    if (pending || !focusEmail.current) return;
    focusEmail.current = false;
    const input = formRef.current?.elements.namedItem("email");
    if (input instanceof HTMLElement) input.focus();
  }, [pending]);
  const query = alternateQuery ?? `next=${encodeURIComponent(destination)}`;
  const alternate = `${signup ? "/login" : "/signup"}?${query}`;
  const verifyPath = `/verify-email?next=${encodeURIComponent(destination)}`;

  function clearFieldError(field: AuthField) {
    if (fieldErrors[field]) setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  /** A correct password on an unverified account is the only other way into verification. */
  async function continueVerification(address: string) {
    const sent = await authClient.emailOtp.sendVerificationOtp({
      email: address,
      type: "email-verification",
    });
    // A cooldown means a recent code is still valid, so verification can continue with it.
    if (sent.error && sent.error.status !== 429) {
      setError(authEmailError(sent.error));
      return false;
    }
    rememberVerification(address, Date.now() + EMAIL_RESEND_COOLDOWN * 1000);
    router.replace(verifyPath);
    return true;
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
      const address = validation.data.email.toLowerCase();
      const { password } = validation.data;
      const result = signup
        ? await authClient.signUp.email({ email: address, password, name: values.name.trim() })
        : await authClient.signIn.email({ email: address, password, rememberMe: true });
      if (result.error) {
        if (!signup && result.error.code === "EMAIL_NOT_VERIFIED") {
          succeeded = await continueVerification(address);
          return;
        }
        if (signup && accountExists(result.error)) {
          setExistingEmail(true);
          setFieldErrors({ email: "An account with this email already exists." });
          focusEmail.current = true;
          return;
        }
        setError(errorMessage(result.error, signup));
        return;
      }
      succeeded = true;
      if (signup) {
        rememberVerification(address, Date.now() + EMAIL_RESEND_COOLDOWN * 1000);
        router.replace(verifyPath);
        return;
      }
      router.replace(destination);
      router.refresh();
    } catch {
      setError("Connection interrupted. Check your internet connection and try again.");
    } finally {
      // Keep successful submissions locked while navigation completes.
      if (!succeeded) {
        pendingRef.current = false;
        setPending(false);
      }
    }
  }

  return (
    <AuthFrame
      title={signup ? "Your next draft starts here." : "Welcome back."}
      description={
        signup
          ? "Create your account. We’ll email you a code to confirm it’s you."
          : "Log in to your LiveDocs workspace."
      }
      notice={notice}
    >
      <form method="post" ref={formRef} onSubmit={submit} noValidate aria-busy={pending}>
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
              value={email}
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
                setExistingEmail(false);
              }}
              className={fieldClassName}
            />
            {fieldErrors.email ? (
              <p id="email-error" className="text-caption text-danger">
                {fieldErrors.email}
                {existingEmail ? (
                  <>
                    {" "}
                    <Link
                      href={alternate}
                      onClick={(event) => {
                        // A new tab or window loads the page fresh; only this tab picks it up.
                        if (
                          event.button === 0 &&
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey
                        )
                          rememberLoginEmail(email.trim().toLowerCase());
                      }}
                      className={cn(linkClassName, "min-h-0")}
                    >
                      Log in instead
                    </Link>
                  </>
                ) : null}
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
                className={cn(linkClassName, "text-caption")}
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

          <AuthAlert message={error} />

          <div className="pt-2">
            <AuthSubmit
              pending={pending}
              label={signup ? "Create account" : "Log in"}
              pendingLabel={signup ? "Creating your account…" : "Logging in…"}
            />
          </div>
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
          className={linkClassName}
        >
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </AuthFrame>
  );
}
