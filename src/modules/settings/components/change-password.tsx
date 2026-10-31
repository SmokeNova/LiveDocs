"use client";

import * as React from "react";
import { Button } from "@/common-components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/common-components/ui/dialog";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { Switch } from "@/common-components/ui/switch";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/constants";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

type Field = "current" | "next" | "confirm";

function changeError(error: { code?: string; status?: number }): [Field | null, string] {
  if (error.code === "INVALID_PASSWORD") return ["current", "That password isn’t right."];
  if (error.code === "PASSWORD_TOO_SHORT")
    return ["next", `Use at least ${PASSWORD_MIN_LENGTH} characters.`];
  if (error.code === "PASSWORD_TOO_LONG")
    return ["next", `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`];
  if (error.status === 429) return [null, "Too many attempts. Wait a minute, then try again."];
  if (error.status === 401) return [null, "Your session ended. Log in again to change it."];
  return [null, "Your password couldn’t be changed right now. Try again."];
}

function PasswordField({
  ref,
  id,
  label,
  autoComplete,
  value,
  disabled,
  invalid,
  errorId,
  onChange,
}: {
  ref: React.Ref<HTMLInputElement>;
  id: string;
  label: string;
  autoComplete: string;
  value: string;
  disabled: boolean;
  invalid: boolean;
  errorId: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-ui">
        {label}
      </Label>
      <Input
        ref={ref}
        id={id}
        type="password"
        autoComplete={autoComplete}
        value={value}
        maxLength={PASSWORD_MAX_LENGTH + 1}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="text-body h-11"
      />
    </div>
  );
}

/** The password row in Settings and the dialog that changes it. */
export function ChangePassword() {
  const { notify } = useWorkspaceChrome();
  const [open, setOpen] = React.useState(false);
  const [values, setValues] = React.useState({ current: "", next: "", confirm: "" });
  const [signOutOthers, setSignOutOthers] = React.useState(true);
  const [error, setError] = React.useState<{ field: Field | null; message: string } | null>(null);
  const [pending, setPending] = React.useState(false);
  const currentRef = React.useRef<HTMLInputElement>(null);
  const nextRef = React.useRef<HTMLInputElement>(null);
  const confirmRef = React.useRef<HTMLInputElement>(null);
  const errorId = React.useId();

  function change(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setValues({ current: "", next: "", confirm: "" });
      setSignOutOthers(true);
      setError(null);
    }
  }
  function fail(field: Field | null, message: string) {
    setError({ field, message });
    const input = { current: currentRef, next: nextRef, confirm: confirmRef }[field ?? "current"];
    if (field) requestAnimationFrame(() => input.current?.select());
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The dialog is portalled, but React still bubbles its submit to the settings form.
    event.stopPropagation();
    if (pending) return;
    if (!values.current) return fail("current", "Enter your current password.");
    if (values.next.length < PASSWORD_MIN_LENGTH)
      return fail(
        "next",
        `Use at least ${PASSWORD_MIN_LENGTH} characters. A few words works well.`,
      );
    if (values.next.length > PASSWORD_MAX_LENGTH)
      return fail("next", `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`);
    if (values.next === values.current)
      return fail("next", "Choose a password different from your current one.");
    if (values.confirm !== values.next) return fail("confirm", "The passwords don’t match.");
    setPending(true);
    setError(null);
    try {
      const result = await authClient.changePassword({
        currentPassword: values.current,
        newPassword: values.next,
        revokeOtherSessions: signOutOthers,
      });
      setPending(false);
      if (result.error) return fail(...changeError(result.error));
      change(false);
      notify({
        title: "Password changed",
        description: signOutOthers ? "Your other devices were signed out." : undefined,
      });
    } catch {
      setPending(false);
      fail(null, "Connection interrupted. Your password wasn’t changed. Try again.");
    }
  }

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-5 py-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-body-sm text-mist">Password</p>
          <p className="text-caption text-fog mt-1 max-w-96">
            Change the password you log in with. You’ll need your current one.
          </p>
        </div>
        <Button type="button" variant="outline" className="shrink-0" onClick={() => change(true)}>
          Change password
        </Button>
      </div>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent showCloseButton={!pending} initialFocus={currentRef} className="w-[460px]">
          <form onSubmit={submit} noValidate>
            <DialogTitle>Change your password</DialogTitle>
            <DialogDescription className="mt-3">
              Use at least {PASSWORD_MIN_LENGTH} characters. A few memorable words make a strong
              password.
            </DialogDescription>
            <div className="mt-6 grid gap-4">
              {(
                [
                  ["current", "Current password", "current-password", currentRef],
                  ["next", "New password", "new-password", nextRef],
                  ["confirm", "Confirm new password", "new-password", confirmRef],
                ] as const
              ).map(([key, label, autoComplete, ref]) => (
                <PasswordField
                  key={key}
                  ref={ref}
                  id={`password-${key}`}
                  label={label}
                  autoComplete={autoComplete}
                  value={values[key]}
                  disabled={pending}
                  invalid={error?.field === key}
                  errorId={errorId}
                  onChange={(value) => {
                    setValues((current) => ({ ...current, [key]: value }));
                    if (error) setError(null);
                  }}
                />
              ))}
            </div>
            {error ? (
              <p id={errorId} role="alert" className="text-ui text-danger mt-3">
                {error.message}
              </p>
            ) : null}
            <div className="border-graphite-soft mt-6 flex items-center justify-between gap-4 border-t pt-5">
              <div>
                <Label htmlFor="password-sign-out" className="text-ui text-bone">
                  Sign out other devices
                </Label>
                <p id="password-sign-out-help" className="text-caption text-fog mt-1">
                  Recommended if you think someone else knows your password.
                </p>
              </div>
              <Switch
                id="password-sign-out"
                aria-label="Sign out other devices"
                checked={signOutOthers}
                onCheckedChange={setSignOutOthers}
                disabled={pending}
                aria-describedby="password-sign-out-help"
              />
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => change(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={pending}>
                {pending ? "Changing…" : "Change password"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
