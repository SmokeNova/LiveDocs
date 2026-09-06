"use client";

import { SearchIcon } from "lucide-react";

import { Kbd } from "@/common-components/ui/kbd";
import { cn } from "@/lib/utils";

import { useWorkspaceChrome } from "../state/workspace-chrome";

/** The top bar's search affordance. Opens the ⌘K palette. */
function GlobalSearchTrigger() {
  const { setPaletteOpen } = useWorkspaceChrome();

  return (
    <button
      type="button"
      aria-label="Search articles, people, commands"
      onClick={() => setPaletteOpen(true)}
      className={cn(
        "border-graphite text-ash flex h-8 w-8 flex-none cursor-pointer items-center justify-center",
        "gap-2 rounded-lg border bg-white/2 px-0 sm:max-w-[420px] sm:min-w-[170px] sm:flex-1",
        "sm:justify-start sm:pr-2 sm:pl-2.5",
        "transition-[border-color,background,box-shadow,color] duration-(--duration-fast)",
        "hover:border-violet/45 hover:bg-violet/6 hover:text-violet-bright",
        "hover:shadow-[0_0_0_3px_--alpha(var(--color-violet)/8%)]",
      )}
    >
      <SearchIcon aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="text-caption text-fog hidden min-w-0 flex-1 truncate text-left sm:block">
        Search articles, people, commands…
      </span>
      <Kbd className="hidden shrink-0 sm:block">⌘&nbsp;K</Kbd>
    </button>
  );
}

export { GlobalSearchTrigger };
