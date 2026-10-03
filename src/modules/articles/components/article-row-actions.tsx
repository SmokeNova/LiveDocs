"use client";

import { MoreHorizontalIcon, ArrowUpRightIcon, Share2Icon, Trash2Icon } from "lucide-react";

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
        render={<Button variant="subtle" size="icon" className="size-10" />}
        aria-label={`Actions for ${title}`}
      >
        <MoreHorizontalIcon aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onOpen}>
          <ArrowUpRightIcon aria-hidden="true" />
          Open
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onShare}>
          <Share2Icon aria-hidden="true" />
          Share…
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2Icon aria-hidden="true" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { ArticleRowActions };
