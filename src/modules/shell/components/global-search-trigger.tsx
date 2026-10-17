"use client";

import { SearchIcon } from "lucide-react";

import { Kbd } from "@/common-components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { cn } from "@/lib/utils";

import { useWorkspaceChrome } from "../state/workspace-chrome";

/**
 * The top bar's search affordance. Opens the ⌘K palette. `compact` (an article is open) keeps
 * it to an icon so the article's own controls have room; phones reach it from the editor menu.
 */
function GlobalSearchTrigger({ compact = false }: { compact?: boolean }) {
  const { setPaletteOpen } = useWorkspaceChrome();
  const button = (
    <button
      type="button"
      data-global-search-trigger
      aria-label="Search articles and commands"
      onClick={() => setPaletteOpen(true)}
      className={cn(
        "border-graphite text-ash flex h-10 w-10 flex-none cursor-pointer items-center justify-center",
        "gap-2.5 rounded-lg border bg-white/3 px-0",
        !compact && "sm:max-w-96 sm:min-w-40 sm:flex-1 sm:justify-start sm:pr-2.5 sm:pl-3",
        compact && "max-md:hidden",
        "transition-[border-color,background,box-shadow,color] duration-(--duration-fast)",
        "hover:border-signal/45 hover:bg-signal/6 hover:text-signal-bright",
      )}
    >
      <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
      {compact ? null : (
        <>
          <span className="text-ui text-fog hidden min-w-0 flex-1 truncate text-left sm:block">
            Search articles and commands…
          </span>
          <Kbd className="hidden shrink-0 sm:block">⌘&nbsp;K</Kbd>
        </>
      )}
    </button>
  );
  if (!compact) return button;
  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent side="bottom">
        Search <Kbd>⌘&nbsp;K</Kbd>
      </TooltipContent>
    </Tooltip>
  );
}

export { GlobalSearchTrigger };
