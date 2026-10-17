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
  element: HTMLElement;
};
type PluginState = { placeholders: Placeholder[]; decorations: DecorationSet };
type Meta = { add: Omit<Placeholder, "anchor"> } | { remove: string };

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
  // Content inserted exactly here goes before the preview, so a batch's images land in the order
  // they were picked: each one is inserted at its own preview, ahead of the ones still uploading.
  pos ??= tr.mapping.map(placeholder.pos, 1);
  return Math.max(0, Math.min(pos, tr.doc.content.size));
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
        let placeholders = tr.docChanged
          ? value.placeholders.map((placeholder) => ({
              ...placeholder,
              pos: positionAfter(placeholder, tr, oldState),
            }))
          : value.placeholders;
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
