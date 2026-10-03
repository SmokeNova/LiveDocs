import { Extension, Mark, mergeAttributes, Node as TiptapNode } from "@tiptap/core";

import { PRESENCE_COLOR_CLASS } from "@/modules/collaboration/constants";
import type { PresenceColorIndex } from "@/modules/collaboration/types";

function toPresenceColorIndex(value: unknown): PresenceColorIndex {
  const index = Number(value);
  return index >= 1 && index <= 8 ? (index as PresenceColorIndex) : 1;
}

/** Preserves the small set of paragraph variants used by seeded article HTML. */
export const DocumentVariant = Extension.create({
  name: "documentVariant",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph"],
        attributes: {
          variant: {
            default: null,
            parseHTML: (element) => element.getAttribute("data-variant"),
            renderHTML: (attributes) =>
              attributes.variant ? { "data-variant": attributes.variant } : {},
          },
        },
      },
    ];
  },
});

/** A local-only comment anchor. Liveblocks will replace this mark later. */
export const CommentThreadMark = Mark.create({
  name: "commentThread",
  inclusive: false,
  addAttributes() {
    return {
      threadId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-comment-thread"),
        renderHTML: (attributes) =>
          attributes.threadId ? { "data-comment-thread": attributes.threadId } : {},
      },
      status: {
        default: "default",
        parseHTML: (element) => element.getAttribute("data-comment-status") ?? "default",
        renderHTML: (attributes) => ({ "data-comment-status": attributes.status }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "mark[data-comment-thread]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["mark", HTMLAttributes, 0];
  },
});

/** Keeps the prototype's static presence selection inside the editable DOM. */
export const PresenceHighlightMark = Mark.create({
  name: "presenceHighlight",
  inclusive: false,
  addAttributes() {
    return {
      colorIndex: {
        default: 1,
        parseHTML: (element) => Number(element.getAttribute("data-presence-highlight")) || 1,
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-presence-highlight]" }];
  },
  renderHTML({ mark, HTMLAttributes }) {
    const colorIndex = toPresenceColorIndex(mark.attrs.colorIndex);
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-presence-highlight": colorIndex,
        class: PRESENCE_COLOR_CLASS[colorIndex],
      }),
      0,
    ];
  },
});

/** A non-editable visual caret used only by the static collaboration fixture. */
export const RemoteCaretNode = TiptapNode.create({
  name: "remoteCaret",
  group: "inline",
  inline: true,
  atom: true,
  selectable: false,
  addAttributes() {
    return {
      name: {
        default: "Collaborator",
        parseHTML: (element) => element.getAttribute("data-name") ?? "Collaborator",
      },
      colorIndex: {
        default: 1,
        parseHTML: (element) => Number(element.getAttribute("data-color-index")) || 1,
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-remote-caret]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const colorIndex = toPresenceColorIndex(node.attrs.colorIndex);
    const name = String(node.attrs.name);

    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "aria-label": `Cursor for ${name}`,
        "data-remote-caret": "true",
        "data-color-index": colorIndex,
        "data-name": name,
        contenteditable: "false",
        role: "img",
        class: PRESENCE_COLOR_CLASS[colorIndex],
      }),
      ["span", { "aria-hidden": "true", "data-remote-caret-label": "true" }, name],
    ];
  },
});
