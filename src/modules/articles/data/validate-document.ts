import { getSchema, type JSONContent } from "@tiptap/core";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { MAX_DOCUMENT_BYTES } from "@/modules/articles/constants";
import { AppError } from "@/server/errors";
import { safeDocumentUrl } from "@/modules/editor/utils/document-url";

const schema = getSchema(documentExtensions());
const attributes: Record<string, string[]> = {
  paragraph: ["textAlign"],
  heading: ["level", "textAlign"],
  orderedList: ["start", "type"],
  taskItem: ["checked"],
  codeBlock: ["language"],
  image: ["src", "alt", "title", "width", "height"],
  tableCell: ["colspan", "rowspan", "colwidth", "align"],
  tableHeader: ["colspan", "rowspan", "colwidth", "align"],
  link: ["href", "target", "rel", "class", "title"],
};

/**
 * Bound work before recursive ProseMirror parsing; reject unsafe/unsupported attributes. An
 * attribute this list doesn't know is accepted only while it's null: Tiptap upgrades add
 * attributes with null defaults, and rejecting those froze every snapshot holding a link.
 */
export function validateDocument(input: unknown): JSONContent {
  // Names only, never values: enough to find the cause in the logs.
  let reason = "structure";
  const invalid = () => {
    throw new AppError(
      422,
      "INVALID_DOCUMENT",
      "This document contains unsupported formatting or an unsafe link.",
      reason,
    );
  };
  let nodes = 0;
  function inspect(value: unknown, depth: number): void {
    // Past this many nodes the per-node overhead alone exceeds the byte limit, so it's the same
    // "too large" for the person writing it, not unsupported content.
    if (++nodes > 10000)
      throw new AppError(
        413,
        "DOCUMENT_TOO_LARGE",
        "This article is too large. Shorten it before saving.",
        "nodes",
      );
    if (depth > 30 || !value || typeof value !== "object" || Array.isArray(value)) invalid();
    const node = value as JSONContent;
    if (!node.type || typeof node.type !== "string") invalid();
    if (
      Object.keys(node).some((key) => !["type", "attrs", "content", "marks", "text"].includes(key))
    )
      invalid();
    if (node.text !== undefined && (typeof node.text !== "string" || node.type !== "text"))
      invalid();
    if (node.attrs) {
      if (typeof node.attrs !== "object" || Array.isArray(node.attrs)) invalid();
      for (const [key, val] of Object.entries(node.attrs)) {
        if (val === null) continue;
        reason = `${node.type}.${key}`;
        if (!(attributes[node.type!] ?? []).includes(key)) invalid();
        if (key === "href" && !safeDocumentUrl(val)) invalid();
        if (key === "src" && !safeDocumentUrl(val, true)) invalid();
        if (key === "level" && ![1, 2, 3].includes(Number(val))) invalid();
        if (
          ["textAlign", "align"].includes(key) &&
          !["left", "center", "right", "justify"].includes(String(val))
        )
          invalid();
        if (
          ["start", "rowspan", "colspan", "width", "height"].includes(key) &&
          (!Number.isInteger(val) || Number(val) < 1 || Number(val) > 10000)
        )
          invalid();
        if (key === "checked" && typeof val !== "boolean") invalid();
        if (
          key === "colwidth" &&
          (!Array.isArray(val) ||
            val.length > 100 ||
            val.some((n) => !Number.isInteger(n) || n < 1 || n > 10000))
        )
          invalid();
        if (
          ["alt", "title", "language", "type"].includes(key) &&
          (typeof val !== "string" || val.length > 2048)
        )
          invalid();
        if (key === "target" && !["_blank", "_self"].includes(String(val))) invalid();
        if (key === "class" && val !== "") invalid();
        if (
          key === "rel" &&
          val !== "noopener noreferrer nofollow" &&
          val !== "noopener noreferrer"
        )
          invalid();
      }
    }
    reason = "structure";
    if (node.content !== undefined) {
      if (!Array.isArray(node.content)) invalid();
      for (const child of node.content!) inspect(child, depth + 1);
    }
    if (node.marks !== undefined) {
      if (!Array.isArray(node.marks)) invalid();
      for (const mark of node.marks!) inspect(mark, depth + 1);
    }
  }
  inspect(input, 0);
  reason = "schema";
  try {
    const doc = schema.nodeFromJSON(input);
    if (doc.type.name !== "doc") invalid();
    doc.check();
    const normalized = doc.toJSON() as JSONContent;
    // PostgreSQL's JSONB text adds separator whitespace; reserve structural overhead.
    if (Buffer.byteLength(JSON.stringify(normalized)) + nodes * 64 > MAX_DOCUMENT_BYTES)
      throw new AppError(
        413,
        "DOCUMENT_TOO_LARGE",
        "This article is too large. Shorten it before saving.",
      );
    return normalized;
  } catch (error) {
    if (error instanceof AppError) throw error;
    return invalid();
  }
}
