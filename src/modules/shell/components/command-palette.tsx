"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileTextIcon, SearchIcon } from "lucide-react";

import { Dialog, DialogOverlay, DialogPortal } from "@/common-components/ui/dialog";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Kbd } from "@/common-components/ui/kbd";
import { ARTICLES } from "@/modules/articles/data/articles";
import { cn } from "@/lib/utils";

import type { CommandItemKind } from "../types";
import { useWorkspaceChrome } from "../state/workspace-chrome";

type CommandRow = {
  id: string;
  label: string;
  kind: CommandItemKind;
  run: () => void;
};

/**
 * ⌘K palette. Articles first, then actions — the same ordering the real
 * `cmdk` implementation will use once search is served from Postgres FTS.
 */
function CommandPalette() {
  const router = useRouter();
  const { paletteOpen, setPaletteOpen, notify } = useWorkspaceChrome();
  const [query, setQuery] = React.useState("");

  const close = React.useCallback(() => setPaletteOpen(false), [setPaletteOpen]);

  const rows = React.useMemo<CommandRow[]>(() => {
    const needle = query.trim().toLowerCase();

    const articles: CommandRow[] = ARTICLES.filter(
      (article) => !needle || article.title.toLowerCase().includes(needle),
    )
      .slice(0, 6)
      .map((article) => ({
        id: `article-${article.id}`,
        label: article.title,
        kind: "Article",
        run: () => {
          close();
          router.push(`/articles/${article.id}`);
        },
      }));

    const actions = [
      {
        id: "action-new",
        label: "New article",
        kind: "Action" as const,
        run: () => {
          close();
          notify("Draft created");
        },
      },
      {
        id: "action-settings",
        label: "Open settings",
        kind: "Action" as const,
        run: () => {
          close();
          router.push("/settings");
        },
      },
    ].filter(
      (action) => !needle || action.label.toLowerCase().includes(needle),
    ) satisfies CommandRow[];

    return [...articles, ...actions];
  }, [close, query, notify, router]);

  return (
    <Dialog
      open={paletteOpen}
      onOpenChange={(open) => {
        setPaletteOpen(open);
        if (!open) setQuery("");
      }}
    >
      <DialogPortal>
        <DialogOverlay className="bg-void/60" />
        <DialogPrimitive.Popup
          aria-label="Search articles and commands"
          className={cn(
            "bg-obsidian border-graphite shadow-palette fixed top-[20vh] left-1/2 z-50",
            "w-[560px] max-w-[calc(100vw-48px)] -translate-x-1/2 overflow-hidden",
            "rounded-2xl border duration-(--duration-fast) ease-(--ease-out) outline-none",
            "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          )}
        >
          <div
            aria-hidden="true"
            className="h-0.5 bg-[linear-gradient(90deg,transparent,--alpha(var(--color-violet-glint)/95%),transparent)]"
          />

          <div className="border-graphite flex h-12 items-center gap-2.5 border-b px-4">
            <SearchIcon aria-hidden="true" className="text-violet-bright size-4 shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search articles and commands…"
              spellCheck={false}
              autoComplete="off"
              aria-label="Search articles and commands"
              className="text-body-sm text-mist placeholder:text-ash min-w-0 flex-1 bg-transparent outline-none"
            />
            <Kbd>esc</Kbd>
          </div>

          <div className="max-h-[320px] overflow-y-auto p-1">
            {rows.length > 0 ? (
              rows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={row.run}
                  className={cn(
                    "flex h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-left",
                    "transition-[background,box-shadow] duration-(--duration-instant)",
                    "hover:bg-violet/12 hover:shadow-[inset_0_0_0_1px_--alpha(var(--color-violet)/24%)]",
                    "focus-visible:bg-violet/12",
                  )}
                >
                  <span
                    className={cn(
                      "bg-violet/10 text-violet-bright grid size-6.5 shrink-0 place-items-center",
                      "rounded-md shadow-[inset_0_0_0_1px_--alpha(var(--color-violet)/24%)]",
                    )}
                  >
                    <FileTextIcon aria-hidden="true" className="size-3.5" />
                  </span>
                  <span className="text-caption text-mist min-w-0 flex-1 truncate">
                    {row.label}
                  </span>
                  <span className="text-micro text-ash tracking-[0.05em] uppercase">
                    {row.kind}
                  </span>
                </button>
              ))
            ) : (
              <p className="text-caption text-ash p-6 text-center">No results</p>
            )}
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

export { CommandPalette };
