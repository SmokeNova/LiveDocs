"use client";
import { DownloadIcon, FileCodeIcon, FileTextIcon, FileTypeIcon } from "lucide-react";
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

/** One menu item per format; each is a plain link, so the browser handles the download. */
function DownloadItems({ href }: { href: string }) {
  return EXPORT_FORMATS.map((format) => {
    const Icon = ICONS[format.id];
    return (
      <DropdownMenuItem
        key={format.id}
        render={<a href={`${href}?format=${format.id}`} download />}
      >
        <Icon aria-hidden="true" />
        {format.label}
        <span className="text-ash text-meta ml-auto pl-4 font-mono">.{format.extension}</span>
      </DropdownMenuItem>
    );
  });
}

/** Header download button: opens a menu of formats. */
export function DownloadMenu({ href, className }: { href: string; className?: string }) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={<Button variant="subtle" size="icon" className={className} />}
              aria-label="Download"
            />
          }
        >
          <DownloadIcon aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="bottom">Download</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Download as</DropdownMenuLabel>
          <DownloadItems href={href} />
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The same formats as a labelled group inside another menu (the phone ⋯ menu). */
export function DownloadMenuGroup({ href }: { href: string }) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Download as</DropdownMenuLabel>
      <DownloadItems href={href} />
    </DropdownMenuGroup>
  );
}
