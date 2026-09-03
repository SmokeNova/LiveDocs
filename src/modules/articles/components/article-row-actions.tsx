"use client";

import { MoreHorizontalIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";

type ArticleRowActionsProps = {
  title: string;
  onOpen: () => void;
  onShare: () => void;
  onDelete: () => void;
};

function ArticleRowActions({ title, onOpen, onShare, onDelete }: ArticleRowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="subtle" size="icon-toolbar" />}
        aria-label={`Actions for ${title}`}
      >
        <MoreHorizontalIcon aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onClick={onOpen}>Open</DropdownMenuItem>
        <DropdownMenuItem onClick={onShare}>Share…</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { ArticleRowActions };
