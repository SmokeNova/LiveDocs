"use client";

import { CommandIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";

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

import { CURRENT_USER } from "../data/session";
import { useWorkspaceChrome } from "../state/workspace-chrome";

function AccountMenu() {
  const { setPaletteOpen, notify } = useWorkspaceChrome();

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
            "from-violet-glint to-violet-deep text-paper grid size-6.5 place-items-center",
            "shadow-brand rounded-full bg-linear-[140deg,var(--tw-gradient-stops)]",
            "text-micro font-strong",
          )}
        >
          {toInitials(CURRENT_USER.name)}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[232px]" sideOffset={8}>
        <div className="flex items-center gap-2.5 px-2 pt-2.5 pb-3">
          <span
            className={cn(
              "from-violet-glint to-violet-deep text-paper grid size-8 shrink-0 place-items-center",
              "font-strong rounded-full bg-linear-[140deg,var(--tw-gradient-stops)] text-[11px]",
              "shadow-[inset_0_1px_0_--alpha(var(--color-paper)/24%),0_0_14px_-4px_--alpha(var(--color-violet)/95%)]",
            )}
          >
            {toInitials(CURRENT_USER.name)}
          </span>
          <span className="min-w-0">
            <span className="text-caption text-bone block font-medium">{CURRENT_USER.name}</span>
            <span className="text-meta text-ash block truncate">{CURRENT_USER.email}</span>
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

        <DropdownMenuItem onClick={() => notify("Signed out")}>
          <LogOutIcon aria-hidden="true" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { AccountMenu };
