"use client";
import type * as React from "react";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ChartNoAxesColumnIcon,
  CheckIcon,
  CloudOffIcon,
  CloudUploadIcon,
  DownloadIcon,
  EyeIcon,
  LoaderCircleIcon,
  LockKeyholeIcon,
  RadioIcon,
  Share2Icon,
} from "lucide-react";
import { Button } from "@/common-components/ui/button";
import type { ArticleRole } from "@/modules/articles/types";
import { cn } from "@/lib/utils";

export type EditorStatus = "connecting" | "saving" | "saved" | "live" | "offline" | "title-error";

const STATUS = {
  connecting: { icon: LoaderCircleIcon, label: "Connecting…" },
  saving: { icon: CloudUploadIcon, label: "Saving…" },
  saved: { icon: CheckIcon, label: "Saved" },
  /** Read-only participants have nothing to save; they are watching the live document. */
  live: { icon: RadioIcon, label: "Live" },
  offline: { icon: CloudOffIcon, label: "Offline" },
  "title-error": { icon: AlertCircleIcon, label: "Title not saved" },
} as const;

export function EditorTopBar({
  title,
  status,
  role,
  readOnly,
  presence,
  onBack,
  railOpen,
  onToggleRail,
  onShare,
  downloadHref,
}: {
  title: string;
  status: EditorStatus;
  role: ArticleRole;
  readOnly: boolean;
  /** Who else is in the room; rendered by the collaboration module. */
  presence?: React.ReactNode;
  onBack: () => void;
  railOpen: boolean;
  onToggleRail: () => void;
  onShare?: () => void;
  downloadHref?: string;
}) {
  const { icon: Icon, label } = STATUS[status];
  return (
    <div
      role="region"
      aria-label="Article controls"
      className="bg-void border-graphite-soft flex h-14 shrink-0 items-center justify-between gap-2 border-b px-5 sm:gap-6 sm:px-6"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <Button variant="subtle" size="icon" aria-label="Back to articles" onClick={onBack}>
          <ArrowLeftIcon aria-hidden="true" />
        </Button>
        <p className="text-ui text-bone max-w-96 truncate font-medium">{title || "Untitled"}</p>
        <span className="text-meta text-ash border-graphite hidden shrink-0 items-center gap-1.5 border-l pl-3 md:flex">
          {readOnly ? (
            <EyeIcon aria-hidden="true" className="size-3" />
          ) : (
            <LockKeyholeIcon aria-hidden="true" className="size-3" />
          )}
          {readOnly ? `${role} · View only` : role}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {presence}
        <span
          role="status"
          className={cn(
            "text-caption flex h-10 items-center gap-2 px-2",
            status === "title-error" ? "text-danger" : "text-fog",
          )}
        >
          <Icon
            aria-hidden="true"
            className={cn(
              "size-4",
              status === "connecting" && "animate-spin motion-reduce:animate-none",
            )}
          />
          <span className={cn(status === "saved" && "max-sm:sr-only")}>{label}</span>
        </span>
        {downloadHref ? (
          <Button
            variant="outline"
            nativeButton={false}
            render={<a href={downloadHref} />}
            aria-label="Download TXT"
            className="max-sm:size-10 max-sm:p-0"
          >
            <DownloadIcon aria-hidden="true" />
            <span className="hidden sm:inline">Download</span>
          </Button>
        ) : null}
        {onShare ? (
          <Button
            variant="outline"
            onClick={onShare}
            aria-label="Share article"
            className="max-sm:size-10 max-sm:p-0"
          >
            <Share2Icon aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </Button>
        ) : null}
        <Button
          variant="subtle"
          aria-label="Article insights"
          aria-expanded={railOpen}
          aria-controls="editor-insights"
          onClick={onToggleRail}
          className={cn("max-sm:size-10 max-sm:p-0", railOpen && "text-signal-tint bg-white/5")}
        >
          <ChartNoAxesColumnIcon aria-hidden="true" />
          <span className="hidden sm:inline">Insights</span>
        </Button>
      </div>
    </div>
  );
}
