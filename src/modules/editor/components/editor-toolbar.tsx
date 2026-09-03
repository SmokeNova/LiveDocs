"use client";

import * as React from "react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ChevronDownIcon,
  ImageIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  MinusIcon,
  MoreHorizontalIcon,
  Redo2Icon,
  TableIcon,
  Undo2Icon,
} from "lucide-react";

import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Separator } from "@/common-components/ui/separator";
import { cn } from "@/lib/utils";

const BLOCK_TYPES = [
  "Paragraph",
  "Heading 1",
  "Heading 2",
  "Heading 3",
  "Quote",
  "Code block",
] as const;

/**
 * Inline marks. An applied mark is shown with a violet underline bar rather
 * than a violet fill — a filled toggle would compete with the primary action.
 */
const MARKS = [
  { id: "bold", label: "B", aria: "Bold", className: "font-strong text-caption" },
  { id: "italic", label: "I", aria: "Italic", className: "italic text-caption" },
  { id: "underline", label: "U", aria: "Underline", className: "underline text-caption" },
  { id: "strike", label: "S", aria: "Strikethrough", className: "line-through text-caption" },
  { id: "code", label: "</>", aria: "Inline code", className: "font-mono text-[11px]" },
] as const;

const LIST_TOOLS = [
  { icon: ListIcon, label: "Bulleted list" },
  { icon: ListOrderedIcon, label: "Ordered list" },
  { icon: ListTodoIcon, label: "Task list" },
] as const;

const ALIGN_TOOLS = [
  { icon: AlignLeftIcon, label: "Align left" },
  { icon: AlignCenterIcon, label: "Align centre" },
  { icon: AlignRightIcon, label: "Align right" },
] as const;

const INSERT_TOOLS = [
  { icon: LinkIcon, label: "Link" },
  { icon: ImageIcon, label: "Image" },
  { icon: TableIcon, label: "Table" },
  { icon: MinusIcon, label: "Horizontal rule" },
] as const;

function ToolbarDivider() {
  return <Separator orientation="vertical" className="bg-graphite mx-2 h-5" />;
}

function EditorToolbar() {
  const [block, setBlock] = React.useState<string>("Paragraph");
  const [activeMarks, setActiveMarks] = React.useState<Record<string, boolean>>({});

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={cn(
        "bg-carbon border-graphite z-15 flex h-(--toolbar-height) shrink-0 items-center",
        "justify-center border-b px-2",
      )}
    >
      <div className="flex w-full max-w-[776px] items-center justify-center gap-0.5">
        <Button variant="subtle" size="icon-toolbar" aria-label="Undo">
          <Undo2Icon aria-hidden="true" />
        </Button>
        <Button variant="subtle" size="icon-toolbar" aria-label="Redo" disabled>
          <Redo2Icon aria-hidden="true" />
        </Button>

        <ToolbarDivider />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" className="w-30 justify-between" />}
            aria-label="Block type"
          >
            {block}
            <ChevronDownIcon aria-hidden="true" className="size-2.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40">
            <DropdownMenuRadioGroup value={block} onValueChange={setBlock}>
              {BLOCK_TYPES.map((type) => (
                <DropdownMenuRadioItem key={type} value={type}>
                  {type}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <ToolbarDivider />

        {MARKS.map((mark) => {
          const active = activeMarks[mark.id] ?? false;

          return (
            <Button
              key={mark.id}
              variant="subtle"
              size="icon-toolbar"
              aria-label={mark.aria}
              aria-pressed={active}
              className={cn("relative", active && "text-paper")}
              onClick={() =>
                setActiveMarks((current) => ({ ...current, [mark.id]: !current[mark.id] }))
              }
            >
              <span className={cn("leading-none", mark.className)}>{mark.label}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "absolute right-1.5 bottom-0.5 left-1.5 h-0.5 rounded-full",
                  active ? "bg-violet" : "bg-transparent",
                )}
              />
            </Button>
          );
        })}

        <ToolbarDivider />

        {LIST_TOOLS.map(({ icon: Icon, label }) => (
          <Button key={label} variant="subtle" size="icon-toolbar" aria-label={label}>
            <Icon aria-hidden="true" />
          </Button>
        ))}

        <ToolbarDivider />

        {ALIGN_TOOLS.map(({ icon: Icon, label }) => (
          <Button key={label} variant="subtle" size="icon-toolbar" aria-label={label}>
            <Icon aria-hidden="true" />
          </Button>
        ))}

        <ToolbarDivider />

        {INSERT_TOOLS.map(({ icon: Icon, label }) => (
          <Button key={label} variant="subtle" size="icon-toolbar" aria-label={label}>
            <Icon aria-hidden="true" />
          </Button>
        ))}

        <ToolbarDivider />

        <Button variant="subtle" size="icon-toolbar" aria-label="More tools">
          <MoreHorizontalIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export { EditorToolbar };
