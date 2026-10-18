import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import { EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import {
  addUploadPlaceholder,
  removeUploadPlaceholder,
  uploadPlaceholderPlugin,
  uploadPlaceholderPosition,
} from "@/modules/media/utils/upload-placeholder";

const nodes = {
  paragraph: { content: "inline*", group: "block" },
  text: { group: "inline" },
};
const inlineImages = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    ...nodes,
    image: { inline: true, group: "inline", attrs: { src: { default: "" } } },
  },
});
// Like the editor's image node: a block, so dropping one inside a paragraph splits or skips it.
const blockImages = new Schema({
  nodes: {
    doc: { content: "block+" },
    ...nodes,
    image: { group: "block", attrs: { src: { default: "" } } },
  },
});

/** Just enough of a view for the plugin's helpers: state and dispatch. */
function editor(text: string, schema = inlineImages) {
  const view = {
    state: EditorState.create({
      doc: schema.node("doc", null, [schema.node("paragraph", null, [schema.text(text)])]),
      plugins: [uploadPlaceholderPlugin()],
    }),
    dispatch(tr: Transaction) {
      view.state = view.state.apply(tr);
    },
  };
  const add = (id: string, pos: number) =>
    addUploadPlaceholder(view as unknown as EditorView, {
      id,
      pos,
      element: {} as HTMLElement,
    });
  /** The same transaction the extension makes: drop the preview and insert the image there. */
  const land = (id: string, src: string) => {
    const at = uploadPlaceholderPosition(view.state, id)!;
    view.dispatch(
      removeUploadPlaceholder(view.state.tr, id).insert(at, schema.nodes.image.create({ src })),
    );
  };
  const images = () => {
    const found: { src: string; pos: number }[] = [];
    view.state.doc.descendants((node, pos) => {
      if (node.type.name === "image") found.push({ src: node.attrs.src as string, pos });
    });
    return found;
  };
  return { view, add, land, images };
}

describe("upload placeholders", () => {
  it("keeps the image where it was inserted while the writer keeps typing there", () => {
    const { view, add, land, images } = editor("Before ");
    const at = view.state.doc.content.size - 1; // the end of the paragraph
    add("one", at);
    view.dispatch(view.state.tr.insertText("typed while uploading", at));
    expect(uploadPlaceholderPosition(view.state, "one")).toBe(at);
    land("one", "first");
    expect(images()).toEqual([{ src: "first", pos: at }]);
    expect(view.state.doc.textContent).toBe("Before typed while uploading");
  });

  it("lands a batch in the order it was picked", () => {
    const { view, add, land, images } = editor("Text");
    const at = 1;
    for (const id of ["a", "b", "c"]) add(id, at);
    // The extension lands a batch in pick order (each waits for the one before it), so each image
    // must go ahead of the previews still waiting at the same spot.
    land("a", "first");
    land("b", "second");
    land("c", "third");
    expect(images().map((image) => image.src)).toEqual(["first", "second", "third"]);
    expect(images()[0].pos).toBe(at);
    expect(view.state.doc.textContent).toBe("Text");
  });

  it("lands a batch of block images in order at the end of a paragraph", () => {
    // The image is placed after the paragraph rather than at the drop position, so the previews
    // still waiting must follow the image that landed, not the position it was aimed at.
    const { view, add, land } = editor("Text", blockImages);
    const end = view.state.doc.content.size - 1;
    for (const id of ["a", "b", "c"]) add(id, end);
    land("a", "first");
    land("b", "second");
    land("c", "third");
    const blocks: string[] = [];
    view.state.doc.forEach((node) =>
      blocks.push(node.type.name === "image" ? (node.attrs.src as string) : node.textContent),
    );
    expect(blocks).toEqual(["Text", "first", "second", "third"]);
  });

  it("lands a batch of block images in order in the middle of a paragraph", () => {
    const { view, add, land } = editor("Before after", blockImages);
    for (const id of ["a", "b"]) add(id, 7);
    land("a", "first");
    land("b", "second");
    const blocks: string[] = [];
    view.state.doc.forEach((node) =>
      blocks.push(node.type.name === "image" ? (node.attrs.src as string) : node.textContent),
    );
    expect(blocks).toEqual(["Before", "first", "second", " after"]);
  });

  it("follows edits made before the placeholder", () => {
    const { view, add, land, images } = editor("Hello world");
    add("one", 7);
    view.dispatch(view.state.tr.insertText("big ", 1));
    expect(uploadPlaceholderPosition(view.state, "one")).toBe(11);
    land("one", "x");
    expect(images()).toEqual([{ src: "x", pos: 11 }]);
  });
});
