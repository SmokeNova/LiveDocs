import { describe, expect, it } from "vitest";
import { getSchema, type JSONContent } from "@tiptap/core";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { AppError } from "@/server/errors";

const schema = getSchema(documentExtensions());
const text = (value: string, marks?: JSONContent["marks"]): JSONContent => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const paragraph = (...content: JSONContent[]): JSONContent => ({ type: "paragraph", content });
const item = (type: "listItem" | "taskItem", value: string): JSONContent => ({
  type,
  content: [paragraph(text(value))],
});
const cell = (type: "tableHeader" | "tableCell", value: string): JSONContent => ({
  type,
  content: [paragraph(text(value))],
});

// One of every node and mark the editor schema defines.
const sample: JSONContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [text("Heading")] },
    paragraph(
      text("bold", [{ type: "bold" }]),
      text("italic", [{ type: "italic" }]),
      text("underline", [{ type: "underline" }]),
      text("strike", [{ type: "strike" }]),
      text("code", [{ type: "code" }]),
      text("link", [{ type: "link", attrs: { href: "https://example.com/" } }]),
      { type: "hardBreak" },
      text("after the break"),
    ),
    { type: "bulletList", content: [item("listItem", "bullet")] },
    { type: "orderedList", content: [item("listItem", "numbered")] },
    { type: "taskList", content: [item("taskItem", "task")] },
    { type: "blockquote", content: [paragraph(text("quote"))] },
    { type: "codeBlock", content: [text("const a = 1;")] },
    { type: "horizontalRule" },
    { type: "image", attrs: { src: "https://res.cloudinary.com/demo/image/upload/x.png" } },
    {
      type: "table",
      content: [
        { type: "tableRow", content: [cell("tableHeader", "Head")] },
        { type: "tableRow", content: [cell("tableCell", "Cell")] },
      ],
    },
  ],
};

describe("snapshot validation against the editor schema", () => {
  it("covers every node and mark the editor can produce", () => {
    const seen = new Set<string>();
    const visit = (node: JSONContent) => {
      seen.add(node.type!);
      node.marks?.forEach((mark) => seen.add(mark.type));
      node.content?.forEach(visit);
    };
    visit(sample);
    const missing = [...Object.keys(schema.nodes), ...Object.keys(schema.marks)].filter(
      (name) => name !== "text" && !seen.has(name),
    );
    expect(missing).toEqual([]);
  });

  it("accepts the editor's own JSON, with every default attribute filled in", () => {
    // `toJSON` writes every attribute with its default, exactly like the live editor and the
    // Liveblocks room do. A Tiptap upgrade that adds an attribute must not freeze snapshots.
    const editorJson = schema.nodeFromJSON(sample).toJSON() as JSONContent;
    expect(() => validateDocument(editorJson)).not.toThrow();
  });

  it("accepts a link carrying Tiptap's title attribute", () => {
    const link = { href: "https://example.com/", target: "_blank", rel: "noopener noreferrer" };
    for (const title of [null, "A tooltip"])
      expect(() =>
        validateDocument({
          type: "doc",
          content: [paragraph(text("link", [{ type: "link", attrs: { ...link, title } }]))],
        }),
      ).not.toThrow();
  });

  it("still rejects an unknown attribute with a value, and names it for the logs", () => {
    let error: unknown;
    try {
      validateDocument({
        type: "doc",
        content: [{ type: "paragraph", attrs: { onclick: "alert(1)" }, content: [] }],
      });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).detail).toBe("paragraph.onclick");
    expect((error as AppError).message).not.toContain("onclick");
  });
});
