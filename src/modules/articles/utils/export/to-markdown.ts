import { Mark, type JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import type { ExportSource } from "@/modules/articles/types";

/**
 * Markdown has no underline; Tiptap's own `++text++` only renders in a few viewers, so write
 * `<u>` instead. The manager keeps the first handler registered for a name, so this goes first.
 */
const HtmlUnderline = Mark.create({
  name: "underline",
  renderMarkdown: (node, helpers) => `<u>${helpers.renderChildren(node)}</u>`,
});

let manager: MarkdownManager | undefined;

// Tiptap escapes Markdown syntax in text but not `|`, which would split a table cell. A private-use
// character survives that escaping, so cell pipes are swapped out first and escaped afterwards.
const PIPE = "\uE000";

function protectTablePipes(node: JSONContent, inTable = false): JSONContent {
  const table = inTable || node.type === "table";
  return {
    ...node,
    ...(node.text !== undefined && table ? { text: node.text.replaceAll("|", PIPE) } : {}),
    ...(node.content
      ? { content: node.content.map((child) => protectTablePipes(child, table)) }
      : {}),
  };
}

/** GitHub-flavoured Markdown. Alignment has no Markdown form and is dropped. */
export function toMarkdown({ title, content }: ExportSource) {
  manager ??= new MarkdownManager({
    extensions: [HtmlUnderline, ...documentExtensions(true)],
  });
  const heading = title.replace(/([\\`*_[\]#<>])/g, "\\$1");
  const body = manager.serialize(protectTablePipes(content)).replaceAll(PIPE, "\\|").trim();
  return `# ${heading}\n\n${body}\n`;
}
