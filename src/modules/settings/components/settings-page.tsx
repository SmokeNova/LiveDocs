"use client";

import * as React from "react";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { Surface } from "@/common-components/ui/surface";
import { Switch } from "@/common-components/ui/switch";
import { useAccount } from "@/modules/account/components/account-provider";
import { saveAccount } from "@/modules/account/data/account-actions";
import type { Account } from "@/modules/account/types";
import { useRouter } from "next/navigation";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { toInitials } from "@/lib/format";

const EDITOR_WIDTHS = [
  { value: "comfortable", label: "Comfortable · 680px" },
  { value: "wide", label: "Wide · 760px" },
] as const;

function SettingsRow({
  title,
  description,
  control,
  divider = false,
}: {
  title: string;
  description: string;
  control: React.ReactNode;
  divider?: boolean;
}) {
  return (
    <div
      className={
        divider
          ? "border-graphite flex items-center justify-between gap-4 border-b py-3"
          : "flex items-center justify-between gap-4 py-3"
      }
    >
      <div>
        <p className="text-caption text-mist">{title}</p>
        <p className="text-meta text-ash mt-0.5">{description}</p>
      </div>
      {control}
    </div>
  );
}

function SettingsPage() {
  const account = useAccount();
  const router = useRouter();
  const { notify } = useWorkspaceChrome();
  const [name, setName] = React.useState(account.name);
  const [spellcheck, setSpellcheck] = React.useState(account.spellcheck);
  const [editorWidth, setEditorWidth] = React.useState<Account["editorWidth"]>(account.editorWidth);
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const dirty =
    name !== account.name ||
    spellcheck !== account.spellcheck ||
    editorWidth !== account.editorWidth;

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await saveAccount({ name, spellcheck, editorWidth });
        if (!result.ok) {
          setError(result.message);
          return;
        }
        notify("Profile and preferences saved");
        router.refresh();
      } catch {
        setError("Connection interrupted. Please try again.");
      }
    });
  }

  return (
    <>
      <h1 className="text-heading text-paper mb-6 font-normal">Settings</h1>

      <form onSubmit={save} aria-busy={pending}>
        <fieldset disabled={pending}>
          <Surface padding="lg" className="mb-4">
            <h2 className="text-body-sm text-bone mb-4 font-medium">Profile</h2>

            <div className="mb-5 flex items-center gap-3">
              <span className="bg-graphite text-mist text-ui grid size-10 place-items-center rounded-full font-medium">
                {toInitials(account.name)}
              </span>
              <span className="text-meta text-ash">Profile photos are coming later.</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-name">Full name</Label>
                <Input
                  id="settings-name"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={80}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-email">Email</Label>
                <Input
                  id="settings-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={account.email}
                  readOnly
                  aria-describedby="email-help"
                />
              </div>

              <p id="email-help" className="text-meta text-ash sm:col-span-2">
                Email changes will be available when email verification is added.
              </p>
            </div>
          </Surface>

          <Surface padding="lg" className="mb-4">
            <h2 className="text-body-sm text-bone mb-2 font-medium">Preferences</h2>

            <SettingsRow
              divider
              title="Spellcheck"
              description="Underline misspelled words while you write"
              control={
                <Switch
                  checked={spellcheck}
                  onCheckedChange={setSpellcheck}
                  aria-label="Toggle spellcheck"
                />
              }
            />

            <SettingsRow
              title="Editor width"
              description="The measure of the writing column"
              control={
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="outline" />}>
                    {EDITOR_WIDTHS.find((width) => width.value === editorWidth)?.label}
                    <ChevronDownIcon aria-hidden="true" className="size-2.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-50">
                    <DropdownMenuRadioGroup
                      value={editorWidth}
                      onValueChange={(value) => {
                        if (value === "comfortable" || value === "wide") setEditorWidth(value);
                      }}
                    >
                      {EDITOR_WIDTHS.map((width) => (
                        <DropdownMenuRadioItem key={width.value} value={width.value}>
                          {width.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              }
            />
            {error ? (
              <p role="alert" className="text-caption text-danger mt-4">
                {error}
              </p>
            ) : null}
            <div className="mt-5 flex justify-end">
              <Button type="submit" variant="primary" size="lg" disabled={pending || !dirty}>
                {pending ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </Surface>
        </fieldset>
      </form>

      <Surface padding="lg">
        <h2 className="text-body-sm text-bone mb-2 font-medium">Danger zone</h2>
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-caption text-fog max-w-[380px]">
            Account deletion will be available with persistent articles. Contact the project owner
            if you need your account removed in the meantime.
          </p>
          <Button variant="destructive-outline" className="shrink-0" disabled>
            Delete Account
          </Button>
        </div>
      </Surface>
    </>
  );
}

export { SettingsPage };
