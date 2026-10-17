"use client";
import * as React from "react";
import {
  DownloadIcon,
  FileCodeIcon,
  FileTextIcon,
  FileTypeIcon,
  LoaderCircleIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { EXPORT_FORMATS } from "@/modules/articles/constants";
import type { ExportFormat } from "@/modules/articles/types";

const ICONS: Record<ExportFormat, LucideIcon> = {
  txt: FileTextIcon,
  md: FileTypeIcon,
  html: FileCodeIcon,
};

type DownloadProps = {
  /** True while a file is being prepared; downloads are disabled until it settles. */
  pending: boolean;
  onDownload: (format: ExportFormat) => void;
};

function DownloadItems({ pending, onDownload }: DownloadProps) {
  return EXPORT_FORMATS.map((format) => {
    const Icon = ICONS[format.id];
    return (
      <DropdownMenuItem key={format.id} disabled={pending} onClick={() => onDownload(format.id)}>
        <Icon aria-hidden="true" />
        {format.label}
        <span className="text-ash text-meta ml-auto pl-4 font-mono">.{format.extension}</span>
      </DropdownMenuItem>
    );
  });
}

/** Header download button: opens a menu of formats and spins until the chosen file arrives. */
export function DownloadMenu({
  pending,
  onDownload,
  className,
}: DownloadProps & { className?: string }) {
  const label = pending ? "Preparing download…" : "Download";
  const [open, setOpen] = React.useState(false);
  return (
    // Choosing a format closes the menu; it can't reopen until that download settles.
    <DropdownMenu open={open && !pending} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button
                  variant="subtle"
                  size="icon"
                  disabled={pending}
                  aria-busy={pending}
                  className={className}
                />
              }
              aria-label={label}
            />
          }
        >
          {pending ? (
            <LoaderCircleIcon
              aria-hidden="true"
              className="text-signal animate-spin motion-reduce:animate-none"
            />
          ) : (
            <DownloadIcon aria-hidden="true" />
          )}
        </TooltipTrigger>
        <TooltipContent side="bottom">{label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Download as</DropdownMenuLabel>
          <DownloadItems
            pending={pending}
            onDownload={(format) => {
              setOpen(false);
              onDownload(format);
            }}
          />
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The same formats as a labelled group inside another menu (the phone ⋯ menu). */
export function DownloadMenuGroup(props: DownloadProps) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Download as</DropdownMenuLabel>
      <DownloadItems {...props} />
    </DropdownMenuGroup>
  );
}
