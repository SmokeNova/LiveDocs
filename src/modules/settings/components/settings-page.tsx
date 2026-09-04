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
import { CURRENT_USER } from "@/modules/shell/data/session";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { toInitials } from "@/lib/format";

import { DeleteAccountDialog } from "./delete-account-dialog";

const EDITOR_WIDTHS = ["Comfortable · 680px", "Wide · 760px"] as const;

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
  const { notify } = useWorkspaceChrome();
  const [spellcheck, setSpellcheck] = React.useState(true);
  const [editorWidth, setEditorWidth] = React.useState<string>(EDITOR_WIDTHS[0]);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  return (
    <>
      <h1 className="text-heading text-paper mb-6 font-normal">Settings</h1>

      <Surface padding="lg" className="mb-4">
        <h2 className="text-body-sm text-bone mb-4 font-medium">Profile</h2>

        <div className="mb-5 flex items-center gap-3">
          <span className="bg-graphite text-mist text-ui grid size-10 place-items-center rounded-full font-medium">
            {toInitials(CURRENT_USER.name)}
          </span>
          <Button variant="outline">Change Photo</Button>
          <Button variant="subtle">Remove</Button>
        </div>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            notify("Profile saved");
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settings-name">Full name</Label>
            <Input
              id="settings-name"
              name="name"
              autoComplete="name"
              defaultValue={CURRENT_USER.name}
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
              defaultValue={CURRENT_USER.email}
            />
          </div>

          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" variant="primary" size="lg">
              Save Changes
            </Button>
          </div>
        </form>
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
                {editorWidth}
                <ChevronDownIcon aria-hidden="true" className="size-2.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-50">
                <DropdownMenuRadioGroup
                  value={editorWidth}
                  onValueChange={(value) => {
                    setEditorWidth(value);
                    notify("Preference saved");
                  }}
                >
                  {EDITOR_WIDTHS.map((width) => (
                    <DropdownMenuRadioItem key={width} value={width}>
                      {width}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />
      </Surface>

      <Surface padding="lg">
        <h2 className="text-body-sm text-bone mb-2 font-medium">Danger zone</h2>
        <div className="flex items-center justify-between gap-4">
          <p className="text-caption text-fog max-w-[380px]">
            Deleting your account removes every article you own and revokes your access to shared
            ones. This cannot be undone.
          </p>
          <Button
            variant="destructive-outline"
            className="shrink-0"
            onClick={() => setDeleteOpen(true)}
          >
            Delete Account
          </Button>
        </div>
      </Surface>

      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  );
}

export { SettingsPage };
