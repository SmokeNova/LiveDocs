"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckIcon,
  UserRoundIcon,
  SlidersHorizontalIcon,
  ShieldCheckIcon,
  ArrowUpRightIcon,
} from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Label } from "@/common-components/ui/label";
import { Switch } from "@/common-components/ui/switch";
import { useAccount } from "@/modules/account/components/account-provider";
import { saveAccount } from "@/modules/account/data/account-actions";
import { accountSchema } from "@/modules/account/schemas";
import type { Account } from "@/modules/account/types";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { toInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

const sections = [
  { id: "profile", label: "Profile", icon: UserRoundIcon },
  { id: "writing", label: "Writing", icon: SlidersHorizontalIcon },
  { id: "account", label: "Account", icon: ShieldCheckIcon },
];
const widths = [
  {
    value: "comfortable",
    label: "Comfortable",
    measure: "680px",
    description: "A focused column for longer reads.",
  },
  { value: "wide", label: "Wide", measure: "760px", description: "More room for tables and code." },
] as const;

export function SettingsPage() {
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
  function reset() {
    setName(account.name);
    setSpellcheck(account.spellcheck);
    setEditorWidth(account.editorWidth);
    setError(null);
  }
  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = accountSchema.safeParse({ name, spellcheck, editorWidth });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      document.getElementById("settings-name")?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const result = await saveAccount(parsed.data);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setName(parsed.data.name);
        notify("Profile and preferences saved");
        router.refresh();
      } catch {
        setError("Connection interrupted. Your changes are still here. Try saving again.");
      }
    });
  }
  return (
    <>
      <div className="mb-10">
        <h1 className="text-heading-xl text-paper font-medium">Settings</h1>
        <p className="text-body-sm text-fog mt-2">Your identity. Your space to write.</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-12">
        <nav
          aria-label="Settings sections"
          className="flex gap-2 overflow-x-auto lg:sticky lg:top-24 lg:flex-col lg:self-start"
        >
          {sections.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className="text-ui text-fog hover:text-bone flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 transition-colors duration-(--duration-fast) hover:bg-white/4 motion-reduce:transition-none"
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
              <ArrowUpRightIcon
                aria-hidden="true"
                className="text-ash ml-auto hidden size-3 lg:block"
              />
            </a>
          ))}
        </nav>
        <form onSubmit={save} aria-busy={pending} className="min-w-0">
          <fieldset disabled={pending} className="min-w-0">
            <section id="profile" className="scroll-mt-24">
              <div className="mb-6">
                <h2 className="text-subheading text-bone font-medium">Profile</h2>
                <p className="text-ui text-fog mt-2">How you appear in your workspace.</p>
              </div>
              <div className="bg-carbon border-graphite overflow-hidden rounded-xl border">
                <div className="border-graphite-soft flex items-center gap-4 border-b px-5 py-5 sm:px-6">
                  <span
                    className="bg-obsidian text-mist text-lead grid size-14 shrink-0 place-items-center rounded-full font-medium"
                    aria-hidden="true"
                  >
                    {toInitials(name || account.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-body-sm text-bone truncate font-medium">
                      {name || "Your name"}
                    </p>
                    <p className="text-caption text-ash mt-1">Profile photos are coming later.</p>
                  </div>
                </div>
                <div className="grid gap-6 p-5 sm:p-6">
                  <div className="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                    <Label htmlFor="settings-name" className="text-ui">
                      Full name
                    </Label>
                    <Input
                      id="settings-name"
                      name="name"
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                      maxLength={80}
                      className="text-body h-11"
                      aria-describedby={error ? "settings-error" : undefined}
                    />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)]">
                    <Label htmlFor="settings-email" className="text-ui sm:pt-3">
                      Email address
                    </Label>
                    <div>
                      <Input
                        id="settings-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        value={account.email}
                        readOnly
                        aria-describedby="email-help"
                        className="text-body text-fog h-11"
                      />
                      <p id="email-help" className="text-caption text-ash mt-2">
                        Email changes will be available with email verification.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
            <section id="writing" className="mt-10 scroll-mt-24">
              <div className="mb-6">
                <h2 className="text-subheading text-bone font-medium">Writing preferences</h2>
                <p className="text-ui text-fog mt-2">
                  Small adjustments that make the editor yours.
                </p>
              </div>
              <div className="bg-carbon border-graphite rounded-xl border p-5 sm:p-6">
                <div className="border-graphite-soft flex items-center justify-between gap-6 border-b pb-6">
                  <div>
                    <Label htmlFor="settings-spellcheck" className="text-body-sm text-bone">
                      Spellcheck
                    </Label>
                    <p id="spellcheck-help" className="text-caption text-fog mt-1">
                      Underline misspelled words while you write.
                    </p>
                  </div>
                  <Switch
                    id="settings-spellcheck"
                    checked={spellcheck}
                    onCheckedChange={setSpellcheck}
                    aria-describedby="spellcheck-help"
                  />
                </div>
                <fieldset className="mt-6">
                  <legend className="text-body-sm text-bone font-medium">Editor width</legend>
                  <p className="text-caption text-fog mt-1 mb-4">
                    Choose how much room your writing has.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {widths.map((width) => (
                      <label
                        key={width.value}
                        className={cn(
                          "relative cursor-pointer rounded-lg border p-4 transition-[border-color,background-color] duration-(--duration-fast) motion-reduce:transition-none",
                          editorWidth === width.value
                            ? "border-signal/45 bg-white/3"
                            : "border-graphite hover:border-smoke",
                        )}
                      >
                        <input
                          type="radio"
                          name="editor-width"
                          value={width.value}
                          checked={editorWidth === width.value}
                          onChange={() => setEditorWidth(width.value)}
                          className="peer sr-only"
                        />
                        <span className="peer-focus-visible:outline-signal pointer-events-none absolute inset-0 rounded-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2" />
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-ui text-bone font-medium">{width.label}</span>
                          {editorWidth === width.value ? (
                            <CheckIcon aria-hidden="true" className="text-signal-tint size-4" />
                          ) : (
                            <span className="size-4" />
                          )}
                        </span>
                        <span className="text-meta text-ash mt-1 block tabular-nums">
                          {width.measure}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "my-4 flex flex-col gap-1.5",
                            width.value === "comfortable" ? "w-3/4" : "w-full",
                          )}
                        >
                          <span className="bg-smoke h-1 rounded-full" />
                          <span className="bg-graphite-strong h-1 rounded-full" />
                          <span className="bg-graphite-strong h-1 w-2/3 rounded-full" />
                        </span>
                        <span className="text-caption text-fog block">{width.description}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </section>
            <section id="account" className="mt-10 scroll-mt-24">
              <h2 className="text-subheading text-bone font-medium">Account</h2>
              <div className="border-graphite-soft mt-5 flex flex-col items-start justify-between gap-5 border-y py-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-body-sm text-mist">Delete account</p>
                  <p className="text-caption text-fog mt-1 max-w-96">
                    Account deletion is coming later. Contact the project owner if you need your
                    account removed.
                  </p>
                </div>
                <Button variant="destructive-outline" disabled className="shrink-0">
                  Coming later
                </Button>
              </div>
            </section>
          </fieldset>
          <div className="bg-void/95 border-graphite sticky bottom-0 mt-8 border-t py-4">
            {error ? (
              <p id="settings-error" role="alert" className="text-ui text-danger mb-3">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="text-caption text-fog basis-full sm:basis-auto">
                {pending
                  ? "Saving your preferences…"
                  : dirty
                    ? "You have unsaved changes"
                    : "All changes saved"}
              </p>
              <div className="ml-auto flex gap-2">
                <Button type="button" variant="subtle" disabled={pending || !dirty} onClick={reset}>
                  Reset
                </Button>
                <Button type="submit" variant="primary" size="lg" disabled={pending || !dirty}>
                  {pending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
