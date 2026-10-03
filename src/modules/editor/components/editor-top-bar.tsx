"use client";
import {
  ArrowLeftIcon,
  ChartNoAxesColumnIcon,
  CheckIcon,
  CloudUploadIcon,
  AlertCircleIcon,
} from "lucide-react";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { Button } from "@/common-components/ui/button";
import { AccountMenu } from "@/modules/shell/components/account-menu";
import { cn } from "@/lib/utils";

export function EditorTopBar({
  title,
  status,
  onSave,
  onBack,
  railOpen,
  onToggleRail,
}: {
  title: string;
  status: "saved" | "saving" | "unsaved" | "error" | "conflict";
  onSave: () => void;
  onBack: () => void;
  railOpen: boolean;
  onToggleRail: () => void;
}) {
  const Icon =
    status === "saved"
      ? CheckIcon
      : status === "error" || status === "conflict"
        ? AlertCircleIcon
        : CloudUploadIcon;
  return (
    <header className="bg-carbon bg-header-sheen border-graphite flex h-(--topbar-height) shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="subtle" size="icon" aria-label="Back to articles" onClick={onBack}>
          <ArrowLeftIcon aria-hidden="true" />
        </Button>
        <BrandMark size="sm" />
        <div className="hidden min-w-0 sm:block">
          <p className="text-ui text-bone max-w-96 truncate font-medium">{title || "Untitled"}</p>
          <p className="text-meta text-ash">Private article</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onSave}
          disabled={status === "saving" || status === "saved" || status === "conflict"}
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
                    : "Save failed"}
          </span>
        </button>
        <Button
          variant="subtle"
          size="icon"
          aria-label="Article insights"
          aria-expanded={railOpen}
          aria-controls="editor-insights"
          onClick={onToggleRail}
          className={railOpen ? "text-signal-tint bg-white/5" : undefined}
        >
          <ChartNoAxesColumnIcon aria-hidden="true" />
        </Button>
        <AccountMenu />
      </div>
    </header>
  );
}
