"use client";

import * as React from "react";

import { Button } from "@/common-components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common-components/ui/dialog";
import { Input } from "@/common-components/ui/input";
import { CURRENT_USER } from "@/modules/shell/data/session";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

/**
 * Destructive confirmation. The button only enables once the exact email has
 * been typed — the copy states the consequence before the control appears.
 */
function DeleteAccountDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { notify } = useWorkspaceChrome();
  const [confirmation, setConfirmation] = React.useState("");

  const confirmed = confirmation === CURRENT_USER.email;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setConfirmation("");
      }}
    >
      <DialogContent className="w-[480px]">
        <DialogHeader>
          <DialogTitle>Delete Account</DialogTitle>
          <DialogDescription>
            This permanently deletes your account, every article you own, and all comments you have
            written. Type{" "}
            <span className="text-bone font-mono text-[12px]">{CURRENT_USER.email}</span> to
            confirm.
          </DialogDescription>
        </DialogHeader>

        <Input
          className="aria-invalid:border-danger mt-4"
          type="email"
          name="delete-confirmation"
          autoComplete="off"
          spellCheck={false}
          aria-label={`Type ${CURRENT_USER.email} to confirm`}
          placeholder={CURRENT_USER.email}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />

        <DialogFooter className="mt-5">
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button
            variant="destructive"
            disabled={!confirmed}
            className="disabled:bg-danger/32 disabled:text-paper/50"
            onClick={() => {
              onOpenChange(false);
              notify("Account deletion requested", "danger");
            }}
          >
            Delete Account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { DeleteAccountDialog };
