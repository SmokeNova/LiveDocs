import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Transaction } from "@tiptap/pm/state";
import {
  absolutePositionToRelativePosition,
  relativePositionToAbsolutePosition,
  ySyncPluginKey,
} from "y-prosemirror";

type Placeholder = {
  id: string;
  pos: number;
  /** A Yjs relative position: survives remote edits, which replace the whole document. */
  anchor: unknown;
  /** Set when the preview moved past a landed image; it re-anchors once Yjs knows that image. */
  reanchor?: boolean;
  element: HTMLElement;
};
type PluginState = { placeholders: Placeholder[]; decorations: DecorationSet };
type Meta = { add: Omit<Placeholder, "anchor" | "reanchor"> } | { remove: string };

const key = new PluginKey<PluginState>("uploadPlaceholder");

type SyncState = {
  doc: unknown;
  type: unknown;
  binding?: { mapping: unknown } | null;
} | null;
const syncOf = (state: EditorState) => ySyncPluginKey.getState(state) as SyncState;

function anchorAt(state: EditorState, pos: number) {
  const sync = syncOf(state);
  if (!sync?.binding) return null;
  try {
    return absolutePositionToRelativePosition(
      pos,
      sync.type as never,
      sync.binding.mapping as never,
    );
  } catch {
    return null;
  }
}

/** Where a placeholder sits after this transaction. */
function positionAfter(placeholder: Placeholder, tr: Transaction, state: EditorState) {
  const remote = (tr.getMeta(ySyncPluginKey) as { isChangeOrigin?: boolean } | undefined)
    ?.isChangeOrigin;
  const sync = syncOf(state);
  let pos: number | null = null;
  // Remote changes arrive as one whole-document replace, which would collapse a mapped position.
  if (remote && placeholder.anchor && sync?.binding)
    try {
      pos = relativePositionToAbsolutePosition(
        sync.doc as never,
        sync.type as never,
        placeholder.anchor as never,
        sync.binding.mapping as never,
      );
    } catch {
      pos = null;
    }
  // Text typed exactly here goes after the preview, so the image lands where it was inserted.
  pos ??= tr.mapping.map(placeholder.pos, -1);
  return Math.max(0, Math.min(pos, tr.doc.content.size));
}

/**
 * Just after the image this transaction inserted. A block image dropped at the end of a paragraph
 * is placed after the paragraph, not at the drop position, so it's found in the inserted range
 * rather than assumed to sit where it was aimed.
 */
function afterInsertedImage(tr: Transaction) {
  let end: number | null = null;
  tr.mapping.maps.forEach((map, index) =>
    map.forEach((_from, _to, newFrom, newTo) => {
      const rest = tr.mapping.slice(index + 1);
      tr.doc.nodesBetween(rest.map(newFrom, -1), rest.map(newTo), (node, pos) => {
        if (node.type.name === "image") end = pos + node.nodeSize;
      });
    }),
  );
  return end;
}

const decorate = (state: { doc: EditorState["doc"] }, placeholders: Placeholder[]) =>
  DecorationSet.create(
    state.doc,
    placeholders.map((placeholder) =>
      // The same element every time, so progress updates and the preview never re-render.
      Decoration.widget(placeholder.pos, () => placeholder.element, {
        key: placeholder.id,
        side: -1,
        ignoreSelection: true,
      }),
    ),
  );

/**
 * Local-only previews of images being uploaded. They are decorations, not document nodes, so
 * collaborators and the saved snapshot never see a `blob:` URL; the real image node replaces the
 * preview once its Cloudinary URL exists.
 */
export function uploadPlaceholderPlugin() {
  return new Plugin<PluginState>({
    key,
    state: {
      init: () => ({ placeholders: [], decorations: DecorationSet.empty }),
      apply(tr, value, oldState) {
        const meta = tr.getMeta(key) as Meta | undefined;
        if (!meta && !tr.docChanged) return value;
        // Yjs now knows any image that landed in the last transaction, so anchors can include it.
        const current = value.placeholders.map((placeholder) =>
          placeholder.reanchor
            ? { ...placeholder, anchor: anchorAt(oldState, placeholder.pos), reanchor: false }
            : placeholder,
        );
        // When an image lands, the previews waiting at the same spot (the rest of its batch) move
        // to just after it, so a batch lands in the order it was picked.
        const landed =
          meta && "remove" in meta && tr.docChanged
            ? current.find((placeholder) => placeholder.id === meta.remove)
            : undefined;
        const after = landed ? afterInsertedImage(tr) : null;
        let placeholders = tr.docChanged
          ? current.map((placeholder) =>
              landed && after !== null && placeholder.pos === landed.pos
                ? { ...placeholder, pos: after, reanchor: true }
                : { ...placeholder, pos: positionAfter(placeholder, tr, oldState) },
            )
          : current;
        if (meta && "add" in meta)
          placeholders = [
            ...placeholders,
            { ...meta.add, anchor: anchorAt(oldState, meta.add.pos) },
          ];
        if (meta && "remove" in meta)
          placeholders = placeholders.filter((placeholder) => placeholder.id !== meta.remove);
        return { placeholders, decorations: decorate(tr, placeholders) };
      },
    },
    props: {
      decorations: (state) => key.getState(state)?.decorations,
    },
  });
}

export function addUploadPlaceholder(view: EditorView, placeholder: Omit<Placeholder, "anchor">) {
  view.dispatch(view.state.tr.setMeta(key, { add: placeholder } satisfies Meta));
}

/** Marks `tr` to drop the placeholder; combine it with the image insert so they land together. */
export const removeUploadPlaceholder = (tr: Transaction, id: string) =>
  tr.setMeta(key, { remove: id } satisfies Meta);

export const uploadPlaceholderPosition = (state: EditorState, id: string) =>
  key.getState(state)?.placeholders.find((placeholder) => placeholder.id === id)?.pos ?? null;
