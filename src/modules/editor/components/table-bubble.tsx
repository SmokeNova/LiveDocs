"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  BetweenHorizontalEndIcon,
  BetweenHorizontalStartIcon,
  BetweenVerticalEndIcon,
  BetweenVerticalStartIcon,
  PanelTopIcon,
  Trash2Icon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ToolbarButton, ToolbarDivider } from "./editor-toolbar";

/** The table the cursor is in, so the bar sits on the table rather than on the caret. */
function tableElement(editor: Editor) {
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  const element = node instanceof Element ? node : node.parentElement;
  return element?.closest(".tableWrapper, table") ?? null;
}

/** A row-and-column bar above the table while the cursor is inside it. */
export function TableBubble({ editor, scroller }: { editor: Editor; scroller: HTMLElement }) {
  const can = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const check = current.can();
      return {
        deleteRow: check.deleteRow(),
        deleteColumn: check.deleteColumn(),
        header: current.isActive("tableHeader"),
      };
    },
  });
  const run = (command: (chain: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) =>
    command(editor.chain().focus()).run();

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableBubble"
      updateDelay={0}
      // Outside the article, so its prose styles never reach the bar.
      appendTo={() => document.body}
      shouldShow={({ editor: current, view }) =>
        current.isEditable && current.isActive("table") && view.hasFocus()
      }
      getReferencedVirtualElement={() => {
        const element = tableElement(editor);
        return element ? { getBoundingClientRect: () => element.getBoundingClientRect() } : null;
      }}
      options={{
        placement: "top-start",
        offset: 8,
        flip: true,
        shift: { padding: 12 },
        hide: true,
        scrollTarget: scroller,
      }}
      className={cn(
        "not-prose bg-obsidian bg-menu-sheen border-graphite shadow-panel z-30 flex items-center rounded-xl border p-1",
        "max-w-[calc(100vw-24px)] overflow-x-auto",
      )}
    >
      <div role="toolbar" aria-label="Table" className="flex items-center">
        <ToolbarButton
          label="Add row above"
          side="top"
          onClick={() => run((chain) => chain.addRowBefore())}
        >
          <BetweenHorizontalStartIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Add row below"
          side="top"
          onClick={() => run((chain) => chain.addRowAfter())}
        >
          <BetweenHorizontalEndIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Delete row"
          side="top"
          disabled={!can.deleteRow}
          onClick={() => run((chain) => chain.deleteRow())}
          className="hover:text-danger"
        >
          <RowDeleteIcon />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton
          label="Add column left"
          side="top"
          onClick={() => run((chain) => chain.addColumnBefore())}
        >
          <BetweenVerticalStartIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Add column right"
          side="top"
          onClick={() => run((chain) => chain.addColumnAfter())}
        >
          <BetweenVerticalEndIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Delete column"
          side="top"
          disabled={!can.deleteColumn}
          onClick={() => run((chain) => chain.deleteColumn())}
          className="hover:text-danger"
        >
          <ColumnDeleteIcon />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton
          label="Header row"
          side="top"
          pressed={can.header}
          onClick={() => run((chain) => chain.toggleHeaderRow())}
        >
          <PanelTopIcon aria-hidden="true" />
        </ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton
          label="Delete table"
          side="top"
          onClick={() => run((chain) => chain.deleteTable())}
          className="hover:text-danger"
        >
          <Trash2Icon aria-hidden="true" />
        </ToolbarButton>
      </div>
    </BubbleMenu>
  );
}

/** Lucide has no "delete row/column" glyphs; these follow its 24px grid and 2px stroke. */
function RowDeleteIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="8" width="18" height="8" rx="2" />
      <path d="M3 4h18M3 20h18M10 10.5l4 3M14 10.5l-4 3" />
    </svg>
  );
}

function ColumnDeleteIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="8" y="3" width="8" height="18" rx="2" />
      <path d="M4 3v18M20 3v18M10.5 10l3 4M13.5 10l-3 4" />
    </svg>
  );
}
