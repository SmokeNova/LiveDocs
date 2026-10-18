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
import { authClient } from "@/lib/auth-client";

function deleteError(error: { code?: string; status?: number; message?: string }) {
  if (error.code === "INVALID_PASSWORD" || error.code === "PASSWORD_TOO_LONG")
    return "That password isn’t right. Try again.";
  if (error.status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (error.status === 401) return "Your session ended. Log in again to delete your account.";
  return "Your account couldn’t be deleted right now. Nothing was removed. Try again.";
}

/** The danger-zone row in Settings and the password-confirmed dialog it opens. */
export function DeleteAccount({ ownedArticles }: { ownedArticles?: number }) {
  const [open, setOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const errorId = React.useId();
  const articles = !ownedArticles
    ? "Any article you own, with its images, public link and live room"
    : ownedArticles === 1
      ? "Your 1 article, with its images, public link and live room"
      : `Your ${ownedArticles} articles, with their images, public links and live rooms`;

  function change(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setPassword("");
      setError(null);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The dialog is portalled, but React still bubbles its submit to the settings form.
    event.stopPropagation();
    if (pending) return;
    if (!password) {
      setError("Enter your password to confirm.");
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await authClient.deleteUser({ password });
      if (result.error) {
        setError(deleteError(result.error));
        setPending(false);
        requestAnimationFrame(() => inputRef.current?.select());
        return;
      }
      // A full load drops every cached query and live connection along with the session.
      window.location.replace("/signup?deleted=1");
    } catch {
      setError("Connection interrupted. Your account wasn’t deleted. Try again.");
      setPending(false);
    }
  }

  return (
    <>
      <div className="border-graphite-soft mt-5 flex flex-col items-start justify-between gap-5 border-y py-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-body-sm text-mist">Delete account</p>
          <p className="text-caption text-fog mt-1 max-w-96">
            Permanently delete your account, your articles and their images. This can’t be undone.
          </p>
        </div>
        <Button
          type="button"
          variant="destructive-outline"
          className="shrink-0"
          onClick={() => change(true)}
        >
          Delete account
        </Button>
      </div>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent showCloseButton={!pending} initialFocus={inputRef}>
          <form onSubmit={submit} noValidate>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription className="mt-3">
              This permanently deletes your LiveDocs account and can’t be undone. You’ll lose:
            </DialogDescription>
            <ul className="text-ui text-mist marker:text-danger mt-3 grid list-disc gap-1.5 pl-5">
              <li>{articles}</li>
              <li>Your access to articles shared with you, and invitations sent to you</li>
              <li>Your profile, preferences, notifications and sessions on every device</li>
            </ul>
            <p className="text-caption text-ash mt-4">
              Anything you wrote in other people’s articles stays there, since it’s part of their
              documents.
            </p>
            <div className="mt-6 grid gap-2">
              <Label htmlFor="delete-account-password" className="text-ui">
                Enter your password to confirm
              </Label>
              <Input
                ref={inputRef}
                id="delete-account-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError(null);
                }}
                disabled={pending}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className="text-body h-11"
              />
            </div>
            {error ? (
              <p id={errorId} role="alert" className="text-ui text-danger mt-3">
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => change(false)}
              >
                Keep account
              </Button>
              <Button type="submit" variant="destructive" disabled={pending}>
                {pending ? "Deleting…" : "Delete account"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
