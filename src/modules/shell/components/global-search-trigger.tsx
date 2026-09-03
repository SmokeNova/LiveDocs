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
      onClick={() => setPaletteOpen(true)}
      className={cn(
        "border-graphite text-ash flex h-8 min-w-[170px] flex-1 cursor-pointer items-center gap-2",
        "max-w-[420px] rounded-lg border bg-white/2 pr-2 pl-2.5",
        "transition-[border-color,background,box-shadow,color] duration-(--duration-fast)",
        "hover:border-violet/45 hover:bg-violet/6 hover:text-violet-bright",
        "hover:shadow-[0_0_0_3px_--alpha(var(--color-violet)/10%),0_0_22px_-10px_var(--color-violet)]",
      )}
    >
      <SearchIcon aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="text-caption text-fog min-w-0 flex-1 truncate text-left">
        Search articles, people, commands…
      </span>
      <Kbd className="shrink-0">⌘&nbsp;K</Kbd>
    </button>
  );
}

export { GlobalSearchTrigger };
