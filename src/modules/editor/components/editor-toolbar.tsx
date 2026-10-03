"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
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
import { safeDocumentUrl } from "@/modules/editor/utils/document-url";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

const BLOCK_TYPES = [
  "Paragraph",
  "Heading 1",
  "Heading 2",
  "Heading 3",
  "Quote",
  "Code block",
] as const;

type BlockType = (typeof BLOCK_TYPES)[number];

const MARKS = [
  { id: "bold", label: "B", aria: "Bold", className: "font-strong text-caption" },
  { id: "italic", label: "I", aria: "Italic", className: "italic text-caption" },
  { id: "underline", label: "U", aria: "Underline", className: "underline text-caption" },
  { id: "strike", label: "S", aria: "Strikethrough", className: "line-through text-caption" },
  { id: "code", label: "</>", aria: "Inline code", className: "font-mono text-[11px]" },
] as const;

const EMPTY_TOOLBAR_STATE = {
  block: "Paragraph" as BlockType,
  canRedo: false,
  canUndo: false,
  isBold: false,
  isBulletList: false,
  isCode: false,
  isItalic: false,
  isLink: false,
  isOrderedList: false,
  isStrike: false,
  isTable: false,
  isTaskList: false,
  isUnderline: false,
  textAlign: "left" as "center" | "left" | "right",
};

function getBlockType(editor: Editor): BlockType {
  if (editor.isActive("heading", { level: 1 })) return "Heading 1";
  if (editor.isActive("heading", { level: 2 })) return "Heading 2";
  if (editor.isActive("heading", { level: 3 })) return "Heading 3";
  if (editor.isActive("blockquote")) return "Quote";
  if (editor.isActive("codeBlock")) return "Code block";
  return "Paragraph";
}

function ToolbarDivider() {
  return <Separator orientation="vertical" className="bg-graphite mx-2 h-5" />;
}

function EditorToolbar({ editor }: { editor: Editor | null }) {
  const { notify } = useWorkspaceChrome();
  const toolbarState =
    useEditorState({
      editor,
      selector: ({ editor: currentEditor }) => {
        if (!currentEditor) return EMPTY_TOOLBAR_STATE;

        return {
          block: getBlockType(currentEditor),
          canRedo: currentEditor.can().redo(),
          canUndo: currentEditor.can().undo(),
          isBold: currentEditor.isActive("bold"),
          isBulletList: currentEditor.isActive("bulletList"),
          isCode: currentEditor.isActive("code"),
          isItalic: currentEditor.isActive("italic"),
          isLink: currentEditor.isActive("link"),
          isOrderedList: currentEditor.isActive("orderedList"),
          isStrike: currentEditor.isActive("strike"),
          isTable: currentEditor.isActive("table"),
          isTaskList: currentEditor.isActive("taskList"),
          isUnderline: currentEditor.isActive("underline"),
          textAlign: currentEditor.isActive({ textAlign: "center" })
            ? ("center" as const)
            : currentEditor.isActive({ textAlign: "right" })
              ? ("right" as const)
              : ("left" as const),
        };
      },
    }) ?? EMPTY_TOOLBAR_STATE;

  const setBlockType = (block: BlockType) => {
    if (!editor) return;

    if (block === "Heading 1") editor.chain().focus().setHeading({ level: 1 }).run();
    else if (block === "Heading 2") editor.chain().focus().setHeading({ level: 2 }).run();
    else if (block === "Heading 3") editor.chain().focus().setHeading({ level: 3 }).run();
    else if (block === "Quote") editor.chain().focus().setBlockquote().run();
    else if (block === "Code block") editor.chain().focus().setCodeBlock().run();
    else editor.chain().focus().setParagraph().run();
  };

  const toggleMark = (mark: (typeof MARKS)[number]["id"]) => {
    if (!editor) return;

    if (mark === "bold") editor.chain().focus().toggleBold().run();
    else if (mark === "italic") editor.chain().focus().toggleItalic().run();
    else if (mark === "underline") editor.chain().focus().toggleUnderline().run();
    else if (mark === "strike") editor.chain().focus().toggleStrike().run();
    else editor.chain().focus().toggleCode().run();
  };

  const editLink = () => {
    if (!editor) return;

    const currentHref = String(editor.getAttributes("link").href ?? "");
    const href = window.prompt("Enter a link URL", currentHref || "https://");
    if (href === null) return;

    if (!href.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    if (!safeDocumentUrl(href.trim())) {
      notify("Use an HTTP, HTTPS, email or telephone link.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };

  const insertImage = () => {
    if (!editor) return;

    const src = window.prompt("Enter an image URL", "https://");
    if (!src?.trim()) return;
    if (!safeDocumentUrl(src.trim(), true)) {
      notify("Use an HTTPS image URL.");
      return;
    }

    const alt = window.prompt("Describe the image for screen readers");
    if (!alt?.trim()) return;

    editor.chain().focus().setImage({ src: src.trim(), alt: alt.trim() }).run();
  };

  const markIsActive = (mark: (typeof MARKS)[number]["id"]) => {
    if (mark === "bold") return toolbarState.isBold;
    if (mark === "italic") return toolbarState.isItalic;
    if (mark === "underline") return toolbarState.isUnderline;
    if (mark === "strike") return toolbarState.isStrike;
    return toolbarState.isCode;
  };

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={cn(
        "bg-carbon border-graphite z-15 flex h-(--toolbar-height) shrink-0 items-center",
        "justify-start overflow-x-auto overscroll-x-contain border-b px-2 sm:justify-center",
      )}
    >
      <div className="mx-0 flex w-full max-w-[776px] min-w-max items-center justify-start gap-0.5 sm:mx-auto sm:justify-center">
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Undo"
          disabled={!editor || !toolbarState.canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2Icon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Redo"
          disabled={!editor || !toolbarState.canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2Icon aria-hidden="true" />
        </Button>

        <ToolbarDivider />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" className="w-30 justify-between" disabled={!editor} />
            }
            aria-label="Block type"
          >
            {toolbarState.block}
            <ChevronDownIcon aria-hidden="true" className="size-2.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40">
            <DropdownMenuRadioGroup
              value={toolbarState.block}
              onValueChange={(value) => setBlockType(value as BlockType)}
            >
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
          const active = markIsActive(mark.id);

          return (
            <Button
              key={mark.id}
              variant="subtle"
              size="icon-toolbar"
              aria-label={mark.aria}
              aria-pressed={active}
              disabled={!editor}
              className={cn("relative", active && "text-paper")}
              onClick={() => toggleMark(mark.id)}
            >
              <span className={cn("leading-none", mark.className)}>{mark.label}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "absolute right-1.5 bottom-0.5 left-1.5 h-0.5 rounded-full",
                  active ? "bg-signal" : "bg-transparent",
                )}
              />
            </Button>
          );
        })}

        <ToolbarDivider />

        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Bulleted list"
          aria-pressed={toolbarState.isBulletList}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <ListIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Ordered list"
          aria-pressed={toolbarState.isOrderedList}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrderedIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Task list"
          aria-pressed={toolbarState.isTaskList}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
        >
          <ListTodoIcon aria-hidden="true" />
        </Button>

        <ToolbarDivider />

        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Align left"
          aria-pressed={toolbarState.textAlign === "left"}
          disabled={!editor}
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeftIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Align centre"
          aria-pressed={toolbarState.textAlign === "center"}
          disabled={!editor}
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenterIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Align right"
          aria-pressed={toolbarState.textAlign === "right"}
          disabled={!editor}
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        >
          <AlignRightIcon aria-hidden="true" />
        </Button>

        <ToolbarDivider />

        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Edit link"
          aria-pressed={toolbarState.isLink}
          disabled={!editor}
          onClick={editLink}
        >
          <LinkIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Insert image from URL"
          disabled={!editor}
          onClick={insertImage}
        >
          <ImageIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Insert table"
          aria-pressed={toolbarState.isTable}
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <TableIcon aria-hidden="true" />
        </Button>
        <Button
          variant="subtle"
          size="icon-toolbar"
          aria-label="Insert horizontal rule"
          disabled={!editor}
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        >
          <MinusIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export { EditorToolbar };
