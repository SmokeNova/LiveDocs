"use client";

import * as React from "react";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ChevronDownIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ImageIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  MinusIcon,
  PilcrowIcon,
  Redo2Icon,
  SquareCodeIcon,
  TableIcon,
  TextQuoteIcon,
  Undo2Icon,
  UploadIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Input } from "@/common-components/ui/input";
import { Kbd } from "@/common-components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/common-components/ui/popover";
import { Separator } from "@/common-components/ui/separator";
import {
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGES_PER_ARTICLE,
} from "@/modules/media/constants";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { cn } from "@/lib/utils";
import { parseUploadedImage } from "@/modules/media/utils/image-paths";
import { safeDocumentUrl } from "@/modules/editor/utils/document-url";

type BlockType = "Text" | "Heading 1" | "Heading 2" | "Heading 3" | "Quote" | "Code block";

/** Each style previews itself in the menu; shortcuts are Tiptap's defaults. */
const BLOCK_TYPES: {
  type: BlockType;
  short: string;
  icon: LucideIcon;
  preview: string;
  keys: string[];
}[] = [
  { type: "Text", short: "Text", icon: PilcrowIcon, preview: "text-ui", keys: ["Mod", "Alt", "0"] },
  {
    type: "Heading 1",
    short: "Heading 1",
    icon: Heading1Icon,
    preview: "text-subheading text-paper font-medium",
    keys: ["Mod", "Alt", "1"],
  },
  {
    type: "Heading 2",
    short: "Heading 2",
    icon: Heading2Icon,
    preview: "text-body-lg text-paper font-medium",
    keys: ["Mod", "Alt", "2"],
  },
  {
    type: "Heading 3",
    short: "Heading 3",
    icon: Heading3Icon,
    preview: "text-body-sm text-bone font-medium",
    keys: ["Mod", "Alt", "3"],
  },
  {
    type: "Quote",
    short: "Quote",
    icon: TextQuoteIcon,
    preview: "text-ui text-fog",
    keys: ["Mod", "Shift", "B"],
  },
  {
    type: "Code block",
    short: "Code",
    icon: SquareCodeIcon,
    preview: "font-mono text-caption",
    keys: ["Mod", "Alt", "C"],
  },
];

const MARKS = [
  {
    id: "bold",
    label: "B",
    aria: "Bold",
    className: "font-strong text-caption",
    keys: ["Mod", "B"],
  },
  {
    id: "italic",
    label: "I",
    aria: "Italic",
    className: "italic text-caption",
    keys: ["Mod", "I"],
  },
  {
    id: "underline",
    label: "U",
    aria: "Underline",
    className: "underline text-caption",
    keys: ["Mod", "U"],
  },
  {
    id: "strike",
    label: "S",
    aria: "Strikethrough",
    className: "line-through text-caption",
    keys: ["Mod", "Shift", "S"],
  },
  {
    id: "code",
    label: "</>",
    aria: "Inline code",
    className: "font-mono text-[11px]",
    keys: ["Mod", "E"],
  },
] as const;

const EMPTY_TOOLBAR_STATE = {
  block: "Text" as BlockType,
  canRedo: false,
  canUndo: false,
  isBold: false,
  isBulletList: false,
  isCode: false,
  isImage: false,
  isItalic: false,
  uploadedImages: 0,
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
  return "Text";
}

/** The toolbar only renders in the browser, so the platform can be read during render. */
const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function shortcutText(keys: readonly string[]) {
  const mac = isMac();
  const names: Record<string, string> = mac
    ? { Mod: "⌘", Alt: "⌥", Shift: "⇧" }
    : { Mod: "Ctrl", Alt: "Alt", Shift: "Shift" };
  return keys.map((key) => names[key] ?? key).join(mac ? "" : "+");
}

function ToolbarDivider() {
  return (
    <Separator
      orientation="vertical"
      className="bg-graphite mx-1.5 h-5 data-vertical:self-center"
    />
  );
}

type ToolbarButtonProps = Omit<React.ComponentProps<typeof Button>, "aria-label" | "render"> & {
  label: string;
  /** Another trigger (a popover's) to render instead of the default button. */
  render?: React.ReactElement;
  keys?: readonly string[];
  pressed?: boolean;
  /** Where the tooltip opens; floating bars above content use "top". */
  side?: "top" | "bottom" | "left" | "right";
};

/** A 28px toolbar button whose tooltip names it and shows its shortcut. */
function ToolbarButton({
  label,
  keys,
  pressed,
  render,
  side = "bottom",
  className,
  children,
  ...props
}: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          render ?? (
            <Button
              variant="subtle"
              size="icon-toolbar"
              aria-label={label}
              aria-pressed={pressed}
              className={cn(
                "relative",
                pressed && "text-paper hover:text-paper bg-white/6",
                className,
              )}
              {...props}
            />
          )
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {keys ? <Kbd>{shortcutText(keys)}</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}

function EditorToolbar({ editor, words }: { editor: Editor | null; words: number }) {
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
          isImage: currentEditor.isActive("image"),
          isItalic: currentEditor.isActive("italic"),
          uploadedImages: uploadedImages(currentEditor),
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

  const markIsActive = (mark: (typeof MARKS)[number]["id"]) => {
    if (mark === "bold") return toolbarState.isBold;
    if (mark === "italic") return toolbarState.isItalic;
    if (mark === "underline") return toolbarState.isUnderline;
    if (mark === "strike") return toolbarState.isStrike;
    return toolbarState.isCode;
  };

  const current = BLOCK_TYPES.find((entry) => entry.type === toolbarState.block) ?? BLOCK_TYPES[0];
  const CurrentIcon = current.icon;
  const disabled = !editor;

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={cn(
        "bg-carbon border-graphite z-15 flex h-(--toolbar-height) shrink-0 items-center border-b",
        "overflow-x-auto overscroll-x-contain px-2 sm:px-3",
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      )}
    >
      <div className="flex w-full min-w-max items-center gap-0.5">
        <ToolbarButton
          label="Undo"
          keys={["Mod", "Z"]}
          disabled={disabled || !toolbarState.canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2Icon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          keys={["Mod", "Shift", "Z"]}
          disabled={disabled || !toolbarState.canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2Icon aria-hidden="true" />
        </ToolbarButton>

        <ToolbarDivider />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className="text-mist hover:text-paper aria-expanded:text-paper h-8 gap-2 bg-white/2 pr-2 pl-2.5 sm:w-33 sm:justify-between"
                disabled={disabled}
              />
            }
            aria-label={`Text style: ${current.type}`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CurrentIcon aria-hidden="true" className="text-fog size-4" />
              <span className="truncate max-sm:hidden">{current.short}</span>
            </span>
            <ChevronDownIcon aria-hidden="true" className="text-fog size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuRadioGroup
              value={toolbarState.block}
              onValueChange={(value) => setBlockType(value as BlockType)}
            >
              {BLOCK_TYPES.map(({ type, icon: Icon, preview, keys }) => (
                <DropdownMenuRadioItem key={type} value={type}>
                  <Icon aria-hidden="true" />
                  <span className={cn("min-w-0 flex-1 truncate", preview)}>{type}</span>
                  <span className="text-micro text-ash font-mono">{shortcutText(keys)}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <ToolbarDivider />

        {MARKS.map((mark) => (
          <ToolbarButton
            key={mark.id}
            label={mark.aria}
            keys={mark.keys}
            pressed={markIsActive(mark.id)}
            disabled={disabled}
            onClick={() => toggleMark(mark.id)}
          >
            <span className={cn("leading-none", mark.className)}>{mark.label}</span>
          </ToolbarButton>
        ))}

        <ToolbarDivider />

        <ToolbarButton
          label="Bulleted list"
          keys={["Mod", "Shift", "8"]}
          pressed={toolbarState.isBulletList}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <ListIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          keys={["Mod", "Shift", "7"]}
          pressed={toolbarState.isOrderedList}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrderedIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Task list"
          keys={["Mod", "Shift", "9"]}
          pressed={toolbarState.isTaskList}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
        >
          <ListTodoIcon aria-hidden="true" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          label="Align left"
          keys={["Mod", "Shift", "L"]}
          pressed={toolbarState.textAlign === "left"}
          disabled={disabled}
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeftIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Align centre"
          keys={["Mod", "Shift", "E"]}
          pressed={toolbarState.textAlign === "center"}
          disabled={disabled}
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenterIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Align right"
          keys={["Mod", "Shift", "R"]}
          pressed={toolbarState.textAlign === "right"}
          disabled={disabled}
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        >
          <AlignRightIcon aria-hidden="true" />
        </ToolbarButton>

        <ToolbarDivider />

        <LinkControl editor={editor} active={toolbarState.isLink} />
        <ImageControl
          editor={editor}
          active={toolbarState.isImage}
          uploaded={toolbarState.uploadedImages}
        />
        <ToolbarButton
          label="Insert table"
          pressed={toolbarState.isTable}
          disabled={disabled}
          onClick={() =>
            editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <TableIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Divider"
          disabled={disabled}
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        >
          <MinusIcon aria-hidden="true" />
        </ToolbarButton>

        <p
          aria-live="off"
          className="text-meta text-ash ml-auto pr-1 pl-6 whitespace-nowrap tabular-nums max-sm:hidden"
        >
          {words.toLocaleString()} {words === 1 ? "word" : "words"}
        </p>
      </div>
    </div>
  );
}

/** A small form beside the toolbar button: the URL is checked before it reaches the document. */
function ToolbarForm({
  label,
  icon,
  pressed,
  editor,
  title,
  onOpen,
  children,
  onSubmit,
  open,
  onOpenChange,
}: {
  label: string;
  icon: React.ReactNode;
  pressed?: boolean;
  editor: Editor | null;
  title: string;
  onOpen: () => void;
  children: React.ReactNode;
  onSubmit: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) onOpen();
      }}
    >
      <ToolbarButton
        label={label}
        pressed={pressed}
        render={
          <PopoverTrigger
            render={
              <Button
                variant="subtle"
                size="icon-toolbar"
                aria-label={label}
                aria-pressed={pressed}
                disabled={!editor}
                className={cn(pressed && "text-paper hover:text-paper bg-white/6")}
              />
            }
          />
        }
      >
        {icon}
      </ToolbarButton>
      <PopoverContent align="start" className="w-[min(340px,calc(100vw-24px))]">
        <form
          className="flex flex-col gap-3 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <p className="text-caption text-bone font-medium">{title}</p>
          {children}
        </form>
      </PopoverContent>
    </Popover>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return message ? (
    <p id={id} role="alert" className="text-meta text-danger">
      {message}
    </p>
  ) : null;
}

function LinkControl({ editor, active }: { editor: Editor | null; active: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [href, setHref] = React.useState("");
  const [error, setError] = React.useState("");
  const close = () => {
    setOpen(false);
    editor?.commands.focus();
  };
  return (
    <ToolbarForm
      label={active ? "Edit link" : "Add link"}
      title={active ? "Edit link" : "Add link"}
      icon={<LinkIcon aria-hidden="true" />}
      pressed={active}
      editor={editor}
      open={open}
      onOpenChange={setOpen}
      onOpen={() => {
        setHref(String(editor?.getAttributes("link").href ?? ""));
        setError("");
      }}
      onSubmit={() => {
        if (!editor) return;
        const value = href.trim();
        if (!value) {
          editor.chain().focus().extendMarkRange("link").unsetLink().run();
          return close();
        }
        if (!safeDocumentUrl(value)) return setError("Use an http(s), email or phone link.");
        editor.chain().focus().extendMarkRange("link").setLink({ href: value }).run();
        close();
      }}
    >
      <Input
        size="sm"
        autoFocus
        value={href}
        onChange={(event) => {
          setHref(event.target.value);
          setError("");
        }}
        placeholder="https://example.com"
        aria-label="Link URL"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby="link-error"
        spellCheck={false}
        type="text"
        inputMode="url"
      />
      <FieldError id="link-error" message={error} />
      <div className="flex justify-end gap-2">
        {active ? (
          <Button
            type="button"
            variant="subtle"
            size="sm"
            onClick={() => {
              editor?.chain().focus().extendMarkRange("link").unsetLink().run();
              close();
            }}
          >
            Remove link
          </Button>
        ) : null}
        <Button type="submit" variant="primary" size="sm">
          {active ? "Update" : "Add link"}
        </Button>
      </div>
    </ToolbarForm>
  );
}

/**
 * Distinct LiveDocs uploads in this document, as the per-article limit counts them once it's saved:
 * the same image shown twice holds one slot, and a pasted image from another article becomes one
 * copy here.
 */
function uploadedImages(editor: Editor) {
  const seen = new Set<string>();
  editor.state.doc.descendants((node) => {
    if (node.type.name !== "image") return !node.isTextblock;
    const image = parseUploadedImage(String(node.attrs.src));
    if (image) seen.add(`${image.articleId}/${image.imageId}`);
    return false;
  });
  return seen.size;
}

function ImageControl({
  editor,
  active,
  uploaded,
}: {
  editor: Editor | null;
  active: boolean;
  uploaded: number;
}) {
  const full = uploaded >= MAX_IMAGES_PER_ARTICLE;
  const countId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [src, setSrc] = React.useState("");
  const [alt, setAlt] = React.useState("");
  const [error, setError] = React.useState("");
  const fileInput = React.useRef<HTMLInputElement>(null);
  return (
    <ToolbarForm
      label={active ? "Edit image" : "Insert image"}
      title={active ? "Edit image" : "Insert image"}
      icon={<ImageIcon aria-hidden="true" />}
      pressed={active}
      editor={editor}
      open={open}
      onOpenChange={setOpen}
      onOpen={() => {
        const current = active ? editor?.getAttributes("image") : undefined;
        setSrc(String(current?.src ?? ""));
        setAlt(String(current?.alt ?? ""));
        setError("");
      }}
      onSubmit={() => {
        if (!editor) return;
        const url = src.trim();
        if (!safeDocumentUrl(url, true)) return setError("Use an https:// image URL.");
        if (!alt.trim()) return setError("Describe the image for people using screen readers.");
        if (active)
          editor.chain().focus().updateAttributes("image", { src: url, alt: alt.trim() }).run();
        else editor.chain().focus().setImage({ src: url, alt: alt.trim() }).run();
        setOpen(false);
      }}
    >
      {active ? null : (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            disabled={full}
            focusableWhenDisabled={full}
            aria-describedby={countId}
            onClick={() => fileInput.current?.click()}
          >
            <UploadIcon aria-hidden="true" />
            Upload from your device
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept={IMAGE_MIME_TYPES.join(",")}
            multiple
            hidden
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (!editor || !files.length) return;
              setOpen(false);
              editor.chain().focus().uploadImages(files).run();
            }}
          />
          <p id={countId} className={cn("text-meta", full ? "text-warning" : "text-ash")}>
            {full
              ? `This article has ${MAX_IMAGES_PER_ARTICLE} uploaded images, the most it can hold. Remove one to upload another, or use a link:`
              : `${uploaded} of ${MAX_IMAGES_PER_ARTICLE} uploaded images. PNG, JPEG, WebP or GIF, up to ${MAX_IMAGE_BYTES / 1024 / 1024} MB. Or use a link:`}
          </p>
        </>
      )}
      <Input
        size="sm"
        autoFocus={!active}
        value={src}
        onChange={(event) => {
          setSrc(event.target.value);
          setError("");
        }}
        placeholder="https://…/image.png"
        aria-label="Image URL"
        spellCheck={false}
        inputMode="url"
      />
      <Input
        size="sm"
        autoFocus={active}
        value={alt}
        onChange={(event) => {
          setAlt(event.target.value);
          setError("");
        }}
        placeholder="Describe the image"
        aria-label="Alt text"
        aria-describedby="image-error"
      />
      <FieldError id="image-error" message={error} />
      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="sm">
          {active ? "Update image" : "Insert image"}
        </Button>
      </div>
    </ToolbarForm>
  );
}

export { EditorToolbar, ToolbarButton, ToolbarDivider, shortcutText };
