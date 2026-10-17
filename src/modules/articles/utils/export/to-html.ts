import type { JSONContent } from "@tiptap/core";
import {
  renderToHTMLString,
  serializeChildrenToHTMLString,
} from "@tiptap/static-renderer/pm/html-string";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import type { ExportSource } from "@/modules/articles/types";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// A standalone file opened outside LiveDocs: light, readable, printable, no external requests
// besides the article's own images.
const STYLES = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
body { margin: 0; background: #fff; color: #1f2328; font: 17px/1.7 Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
main { max-width: 680px; margin: 0 auto; padding: 56px 24px 96px; }
h1, h2, h3 { color: #0d1117; font-weight: 600; line-height: 1.25; margin: 1.6em 0 0.5em; }
h1 { font-size: 2em; } h2 { font-size: 1.5em; } h3 { font-size: 1.25em; }
header h1 { margin-top: 0; font-size: 2.25em; }
.byline { margin: 0 0 2.5em; color: #59636e; font-size: 0.875em; }
p, ul, ol, blockquote, pre, table { margin: 0 0 1em; }
a { color: #0b57d0; }
img { display: block; max-width: 100%; height: auto; margin: 1.5em 0; border-radius: 8px; }
blockquote { margin-left: 0; padding-left: 1em; border-left: 3px solid #d1d9e0; color: #59636e; }
code { font: 0.875em/1.5 "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: #eff1f3; padding: 0.15em 0.35em; border-radius: 4px; }
pre { background: #f6f8fa; padding: 16px; border-radius: 8px; overflow-x: auto; }
pre code { background: none; padding: 0; }
hr { border: 0; border-top: 1px solid #d1d9e0; margin: 2em 0; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid #d1d9e0; padding: 6px 12px; text-align: left; vertical-align: top; }
th { background: #f6f8fa; font-weight: 600; }
th p, td p, li p { margin: 0; }
ul[data-type="taskList"] { list-style: none; padding-left: 0; }
ul[data-type="taskList"] li { display: flex; gap: 0.5em; align-items: baseline; }
@media print { main { padding: 0; } a { color: inherit; } }
`;

function renderBody(content: JSONContent) {
  return renderToHTMLString({
    extensions: documentExtensions(true),
    content,
    options: {
      nodeMapping: {
        // Tiptap's task item output is editor markup (`<label><span/>…`), not a static document.
        taskItem: ({ node, children }) =>
          `<li data-checked="${node.attrs.checked ? "true" : "false"}"><input type="checkbox" disabled${
            node.attrs.checked ? " checked" : ""
          } aria-label="${node.attrs.checked ? "Done" : "Not done"}"><div>${serializeChildrenToHTMLString(children)}</div></li>`,
      },
    },
  });
}

/** A self-contained HTML page. Text is escaped by the renderer; links were validated on save. */
export function toHtml({ title, content, ownerName, updatedAt }: ExportSource) {
  const updated = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(updatedAt),
  );
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="author" content="${escapeHtml(ownerName)}">
<title>${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body>
<main>
<header>
<h1>${escapeHtml(title)}</h1>
<p class="byline">${escapeHtml(ownerName)} · Updated ${updated}</p>
</header>
${renderBody(content)}
</main>
</body>
</html>
`;
}
