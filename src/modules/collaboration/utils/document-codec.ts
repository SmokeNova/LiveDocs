import { getSchema, type JSONContent } from "@tiptap/core";
import { prosemirrorJSONToYDoc, yXmlFragmentToProseMirrorRootNode } from "y-prosemirror";
import * as Y from "yjs";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";

/** The Yjs fragment the Liveblocks Tiptap extension binds to when no `field` is set. */
export const DOCUMENT_FIELD = "default";
const schema = getSchema(documentExtensions());

/** Saved JSON → a Yjs update that creates the same document in an empty room. */
export function encodeDocument(content: JSONContent) {
  return Y.encodeStateAsUpdate(prosemirrorJSONToYDoc(schema, content, DOCUMENT_FIELD));
}

/** A room's Yjs state → ProseMirror JSON, or null while the room has no document yet. */
export function decodeDocument(update: Uint8Array): JSONContent | null {
  const doc = new Y.Doc();
  Y.applyUpdate(doc, update);
  const fragment = doc.getXmlFragment(DOCUMENT_FIELD);
  if (fragment.length === 0) return null;
  return yXmlFragmentToProseMirrorRootNode(fragment, schema).toJSON() as JSONContent;
}
