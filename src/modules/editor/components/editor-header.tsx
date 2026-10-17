"use client";
import * as React from "react";
import {
  AlertCircleIcon,
  ChartNoAxesColumnIcon,
  CheckIcon,
  CloudOffIcon,
  EllipsisIcon,
  LoaderCircleIcon,
  PencilLineIcon,
  SearchIcon,
  Share2Icon,
} from "lucide-react";
import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Input } from "@/common-components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/common-components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { EXPORT_FORMATS } from "@/modules/articles/constants";
import type { ArticleRole } from "@/modules/articles/types";
import { DownloadMenu, DownloadMenuGroup } from "@/modules/editor/components/download-menu";
import { useDownload } from "@/modules/editor/state/use-download";
import { RoomAvatars } from "@/modules/collaboration/components/room-avatars";
import { RoomPeopleMenuGroup } from "@/modules/collaboration/components/room-people";
import type { Person } from "@/modules/collaboration/types";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { cn } from "@/lib/utils";

export type EditorStatus = "connecting" | "saving" | "saved" | "live" | "offline" | "title-error";

const TITLE_LIMIT = 200;

const STATUS = {
  connecting: { icon: LoaderCircleIcon, label: "Connecting…", tone: "text-fog" },
  saving: { icon: LoaderCircleIcon, label: "Saving…", tone: "text-fog" },
  saved: { icon: CheckIcon, label: "Saved", tone: "text-fog" },
  /** Read-only participants have nothing to save; they are watching the live document. */
  live: { icon: null, label: "Live", tone: "text-fog" },
  offline: { icon: CloudOffIcon, label: "Offline", tone: "text-warning" },
  "title-error": { icon: AlertCircleIcon, label: "Title not saved", tone: "text-danger" },
} as const;

function StatusLine({ status, role, readOnly }: EditorStatusProps) {
  const { icon: Icon, label, tone } = STATUS[status];
  return (
    <p className="text-meta flex min-w-0 items-center gap-1.5 whitespace-nowrap">
      <span role="status" className={cn("inline-flex items-center gap-1.5", tone)}>
        {Icon ? (
          <Icon
            aria-hidden="true"
            className={cn(
              "size-3.5",
              (status === "connecting" || status === "saving") &&
                "animate-spin motion-reduce:animate-none",
            )}
          />
        ) : (
          <span
            aria-hidden="true"
            className="bg-success animate-live-pulse size-1.5 rounded-full motion-reduce:animate-none"
          />
        )}
        {label}
      </span>
      <span aria-hidden="true" className="text-graphite-strong">
        ·
      </span>
      <span className="text-ash truncate">{readOnly ? "View only" : role}</span>
    </p>
  );
}

type EditorStatusProps = { status: EditorStatus; role: ArticleRole; readOnly: boolean };

/** The article's identity in the app header: its title, a rename control, save state and role. */
export function ArticleTitleControl({
  title,
  onRename,
  ...status
}: EditorStatusProps & {
  title: string;
  /** Absent for Viewers. Resolves to whether the server stored the new title. */
  onRename?: (title: string) => Promise<boolean>;
}) {
  const shown = title.trim() || "Untitled";
  return (
    <div className="flex max-w-full min-w-0 flex-col max-md:items-start md:max-w-[min(30rem,44vw)] md:items-center">
      <h1 className="flex max-w-full min-w-0 items-center">
        {onRename ? (
          <RenamePopover title={title} onRename={onRename}>
            <span className="truncate">{shown}</span>
          </RenamePopover>
        ) : (
          <span className="text-ui text-bone truncate font-medium">{shown}</span>
        )}
      </h1>
      <StatusLine {...status} />
    </div>
  );
}

function RenamePopover({
  title,
  onRename,
  children,
}: {
  title: string;
  onRename: (title: string) => Promise<boolean>;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(title);
  const [failed, setFailed] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (draft.trim() === title.trim()) return setOpen(false);
    setSaving(true);
    setFailed(false);
    const saved = await onRename(draft);
    setSaving(false);
    if (saved) setOpen(false);
    else setFailed(true);
  }
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setDraft(title);
          setFailed(false);
        }
      }}
    >
      <PopoverTrigger
        aria-label={`Rename article: ${title.trim() || "Untitled"}`}
        className={cn(
          "group text-ui text-bone flex h-8 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg",
          "px-2 font-medium max-md:-ml-2",
          "transition-[background,color] duration-(--duration-fast) hover:bg-white/5",
          "aria-expanded:bg-white/5 motion-reduce:transition-none",
        )}
      >
        {children}
        <span
          aria-hidden="true"
          className={cn(
            "text-fog grid size-6 shrink-0 place-items-center rounded-md bg-white/5",
            "transition-[background,color] duration-(--duration-fast) motion-reduce:transition-none",
            "group-hover:bg-signal/12 group-hover:text-signal-bright",
            "group-aria-expanded:bg-signal/12 group-aria-expanded:text-signal-bright",
          )}
        >
          <PencilLineIcon className="size-3.5" />
        </span>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[min(360px,calc(100vw-24px))] p-0">
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3 p-4">
          <label htmlFor="article-title" className="text-caption text-bone font-medium">
            Article title
          </label>
          <Input
            id="article-title"
            value={draft}
            maxLength={TITLE_LIMIT}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Untitled"
            aria-invalid={failed || undefined}
            aria-describedby="article-title-hint"
          />
          <div className="flex items-center justify-between gap-3">
            <p
              id="article-title-hint"
              role={failed ? "alert" : undefined}
              className={cn("text-meta tabular-nums", failed ? "text-danger" : "text-ash")}
            >
              {failed ? "Couldn’t save. Try again." : `${draft.length}/${TITLE_LIMIT}`}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="subtle" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

/** The editor's actions in the app header; on phones the secondary ones fold into a menu. */
export function EditorHeaderActions({
  self,
  insightsOpen,
  onToggleInsights,
  onShare,
  downloadHref,
}: {
  self: Person;
  insightsOpen: boolean;
  onToggleInsights: () => void;
  onShare?: () => void;
  downloadHref?: string;
}) {
  const { setPaletteOpen, notify } = useWorkspaceChrome();
  const download = useDownload(
    downloadHref,
    (message) => notify({ title: "Download failed", description: message, tone: "danger" }),
    ({ filename, format }) =>
      notify({
        title: `${EXPORT_FORMATS.find((entry) => entry.id === format)?.label ?? "File"} downloaded`,
        description: filename,
      }),
  );
  return (
    <>
      <div className="mr-1 max-md:hidden">
        <RoomAvatars self={self} />
      </div>
      {downloadHref ? (
        <DownloadMenu
          pending={download.pending}
          onDownload={download.download}
          className="max-md:hidden"
        />
      ) : null}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="subtle"
              aria-label="Article insights"
              aria-expanded={insightsOpen}
              aria-controls="editor-insights"
              onClick={onToggleInsights}
              className={cn(
                "h-9 px-2.5 max-md:hidden xl:px-3",
                insightsOpen && "text-signal-tint hover:text-signal-tint bg-white/6",
              )}
            />
          }
        >
          <ChartNoAxesColumnIcon aria-hidden="true" className="size-4" />
          <span className="hidden xl:inline">Insights</span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="xl:hidden">
          {insightsOpen ? "Hide insights" : "Show insights"}
        </TooltipContent>
      </Tooltip>
      {onShare ? (
        <Button
          variant="primary"
          onClick={onShare}
          aria-label="Share article"
          className="max-sm:size-9 max-sm:px-0"
        >
          <Share2Icon aria-hidden="true" />
          <span className="max-sm:hidden">Share</span>
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="subtle" size="icon" className="md:hidden" />}
          aria-label="More article actions"
        >
          <EllipsisIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem onClick={onToggleInsights}>
            <ChartNoAxesColumnIcon aria-hidden="true" />
            Insights
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setPaletteOpen(true)}>
            <SearchIcon aria-hidden="true" />
            Search articles
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {downloadHref ? (
            <>
              <DownloadMenuGroup pending={download.pending} onDownload={download.download} />
              <DropdownMenuSeparator />
            </>
          ) : null}
          <RoomPeopleMenuGroup self={self} />
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
