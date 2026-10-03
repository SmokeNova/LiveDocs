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

function AccountMenu() {
  const account = useAccount();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const { setPaletteOpen, notify } = useWorkspaceChrome();

  async function signOut() {
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign out failed");
      router.replace("/login");
      router.refresh();
    } catch {
      notify("Could not sign out. Please try again.", "danger");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account"
        className={cn(
          "grid size-8 shrink-0 cursor-pointer place-items-center rounded-full",
          "transition-colors duration-(--duration-fast) hover:bg-white/6",
        )}
      >
        <span
          className={cn(
            "bg-signal/8 text-signal-tint border-signal/24 grid size-6.5 place-items-center",
            "rounded-full border",
            "text-micro font-strong",
          )}
        >
          {toInitials(account.name)}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[232px]" sideOffset={8}>
        <div className="flex items-center gap-2.5 px-2 pt-2.5 pb-3">
          <span
            className={cn(
              "bg-signal/8 text-signal-tint border-signal/24 grid size-8 shrink-0 place-items-center",
              "font-strong rounded-full border text-[11px]",
            )}
          >
            {toInitials(account.name)}
          </span>
          <span className="min-w-0">
            <span className="text-caption text-bone block truncate font-medium">
              {account.name}
            </span>
            <span className="text-meta text-ash block truncate">{account.email}</span>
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
