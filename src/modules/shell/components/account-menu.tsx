"use client";

import { CommandIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useAccount } from "@/modules/account/components/account-provider";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { toInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

import { useWorkspaceChrome } from "../state/workspace-chrome";

/** The person's photo when they have one, else their initials. */
function AccountInitialsOrPhoto({ name, image }: { name: string; image: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small, already-sized Cloudinary avatar
  return image ? <img src={image} alt="" className="size-full object-cover" /> : toInitials(name);
}

function AccountMenu() {
  const account = useAccount();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const { setPaletteOpen, notify, canLeave } = useWorkspaceChrome();

  async function signOut() {
    if (!(await canLeave())) return;
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign out failed");
      router.replace("/login");
      router.refresh();
    } catch {
      notify({ title: "Couldn’t sign out", description: "Try again.", tone: "danger" });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account"
        className={cn(
          "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full",
          "transition-colors duration-(--duration-fast) hover:bg-white/6 motion-reduce:transition-none",
        )}
      >
        <span
          className={cn(
            "bg-signal/8 text-signal-tint border-signal/24 grid size-8 place-items-center",
            "overflow-hidden rounded-full border",
            "text-meta font-medium",
          )}
        >
          <AccountInitialsOrPhoto name={account.name} image={account.image} />
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[272px]" sideOffset={8}>
        <div className="flex items-center gap-3 px-3 pt-3 pb-4">
          <span
            className={cn(
              "bg-signal/8 text-signal-tint border-signal/24 grid size-10 shrink-0 place-items-center",
              "text-caption overflow-hidden rounded-full border font-medium",
            )}
          >
            <AccountInitialsOrPhoto name={account.name} image={account.image} />
          </span>
          <span className="min-w-0">
            <span className="text-body-sm text-bone block truncate font-medium">
              {account.name}
            </span>
            <span className="text-caption text-ash block truncate">{account.email}</span>
          </span>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem render={<Link href="/settings" />}>
          <SettingsIcon aria-hidden="true" />
          Account Settings
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => setPaletteOpen(true)}>
          <CommandIcon aria-hidden="true" />
          <span className="flex-1">Command Palette</span>
          <DropdownMenuShortcut>⌘&nbsp;K</DropdownMenuShortcut>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem disabled={signingOut} onClick={signOut}>
          <LogOutIcon aria-hidden="true" />
          {signingOut ? "Signing out…" : "Sign Out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { AccountMenu };
