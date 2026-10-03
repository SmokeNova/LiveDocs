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
      data-global-search-trigger
      aria-label="Search articles and commands"
      onClick={() => setPaletteOpen(true)}
      className={cn(
        "border-graphite text-ash flex h-10 w-10 flex-none cursor-pointer items-center justify-center",
        "gap-2.5 rounded-lg border bg-white/3 px-0 sm:max-w-96 sm:min-w-40 sm:flex-1",
        "sm:justify-start sm:pr-2.5 sm:pl-3",
        "transition-[border-color,background,box-shadow,color] duration-(--duration-fast)",
        "hover:border-signal/45 hover:bg-signal/6 hover:text-signal-bright",
      )}
    >
      <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
      <span className="text-ui text-fog hidden min-w-0 flex-1 truncate text-left sm:block">
        Search articles and commands…
      </span>
      <Kbd className="hidden shrink-0 sm:block">⌘&nbsp;K</Kbd>
    </button>
  );
}

export { GlobalSearchTrigger };
