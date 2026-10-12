"use client";

import { MoreHorizontalIcon, ArrowUpRightIcon, Trash2Icon, Share2Icon } from "lucide-react";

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
  onDelete?: () => void;
  onShare?: () => void;
};

function ArticleRowActions({ title, onOpen, onDelete, onShare }: ArticleRowActionsProps) {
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
        {onShare ? (
          <DropdownMenuItem onClick={onShare}>
            <Share2Icon aria-hidden="true" />
            Share
          </DropdownMenuItem>
        ) : null}
        {onDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2Icon aria-hidden="true" />
              Delete
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { ArticleRowActions };
