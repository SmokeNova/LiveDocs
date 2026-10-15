"use client";
import {
  ArrowLeftIcon,
  ChartNoAxesColumnIcon,
  CheckIcon,
  CloudUploadIcon,
  AlertCircleIcon,
  LockKeyholeIcon,
  Share2Icon,
} from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { cn } from "@/lib/utils";

export function EditorTopBar({
  title,
  status,
  onSave,
  onBack,
  railOpen,
  onToggleRail,
  role = "Owner",
  onShare,
}: {
  title: string;
  status: "saved" | "saving" | "unsaved" | "error" | "conflict" | "unavailable";
  onSave: () => void;
  onBack: () => void;
  railOpen: boolean;
  onToggleRail: () => void;
  role?: string;
  onShare?: () => void;
}) {
  const Icon =
    status === "saved"
      ? CheckIcon
      : status === "error" || status === "conflict"
        ? AlertCircleIcon
        : CloudUploadIcon;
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
          <LockKeyholeIcon aria-hidden="true" className="size-3" />
          {role}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onSave}
          disabled={
            status === "saving" ||
            status === "saved" ||
            status === "conflict" ||
            status === "unavailable"
          }
          aria-label={status === "saved" ? "All changes saved" : "Save article"}
          className={cn(
            "text-caption flex h-10 items-center gap-2 rounded-lg px-2 disabled:cursor-default",
            status === "error" || status === "conflict" ? "text-danger" : "text-fog",
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
          <span role="status">
            {status === "saved"
              ? "Saved"
              : status === "saving"
                ? "Saving…"
                : status === "unsaved"
                  ? "Unsaved"
                  : status === "conflict"
                    ? "Conflict"
                    : status === "unavailable"
                      ? "Read only"
                      : "Save failed"}
          </span>
        </button>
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
