import { describe, expect, it } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { exportArticle } from "@/modules/articles/utils/export/export-article";
import type { ExportSource } from "@/modules/articles/types";

const text = (value: string, marks?: JSONContent["marks"]): JSONContent => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const paragraph = (...content: JSONContent[]): JSONContent => ({ type: "paragraph", content });
const cell = (type: "tableHeader" | "tableCell", value: string): JSONContent => ({
  type,
  content: [paragraph(text(value))],
});

// Every node and mark the editor can produce, run through the same validation as saved snapshots.
const content = validateDocument({
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2, textAlign: "center" },
      content: [text("Section <script>alert(1)</script>")],
    },
    paragraph(
      text("Bold", [{ type: "bold" }]),
      text(" "),
      text("under", [{ type: "underline" }]),
      text(" "),
      text("code | pipe", [{ type: "code" }]),
      text(" "),
      text("link", [{ type: "link", attrs: { href: "https://example.com/?a=1&b=2" } }]),
      text(" C++ *stars* [x]"),
    ),
    {
      type: "bulletList",
      content: [{ type: "listItem", content: [paragraph(text("one"))] }],
    },
    {
      type: "taskList",
      content: [
        { type: "taskItem", attrs: { checked: true }, content: [paragraph(text("done"))] },
        { type: "taskItem", attrs: { checked: false }, content: [paragraph(text("todo"))] },
      ],
    },
    { type: "codeBlock", attrs: { language: "ts" }, content: [text("const a = 1 < 2;")] },
    {
      type: "image",
      attrs: { src: "https://res.cloudinary.com/demo/image/upload/a", alt: 'A "chart"' },
    },
    {
      type: "table",
      content: [
        { type: "tableRow", content: [cell("tableHeader", "Name"), cell("tableHeader", "A|B")] },
        { type: "tableRow", content: [cell("tableCell", "one"), cell("tableCell", "two")] },
      ],
    },
  ],
});
const source: ExportSource = {
  title: 'Q3 <plan> & "notes"',
  content,
  ownerName: "Ada <Admin>",
  updatedAt: "2026-10-17T12:00:00.000Z",
};

describe("article exports", () => {
  it("keeps the plain-text download as the title and the document text", () => {
    const file = exportArticle(source, "txt");
    expect(file.contentType).toBe("text/plain; charset=utf-8");
    expect(file.filename).toBe("Q3 plan  notes.txt");
    expect(file.body.startsWith('Q3 <plan> & "notes"\n\n')).toBe(true);
    expect(file.body).toContain("Bold under code | pipe link");
  });

  it("writes GitHub-flavoured Markdown that escapes text and keeps tables intact", () => {
    const { body, contentType, filename } = exportArticle(source, "md");
    expect(contentType).toBe("text/markdown; charset=utf-8");
    expect(filename).toBe("Q3 plan  notes.md");
    expect(body.startsWith('# Q3 \\<plan\\> & "notes"\n\n')).toBe(true);
    expect(body).toContain("## Section &lt;script&gt;");
    expect(body).toContain("**Bold** <u>under</u> `code | pipe`");
    expect(body).toContain("[link](https://example.com/?a=1&b=2)");
    expect(body).toContain("C++ \\*stars\\* \\[x\\]");
    expect(body).toContain("- [x] done\n- [ ] todo");
    expect(body).toContain("```ts\nconst a = 1 < 2;\n```");
    expect(body).toContain('![A "chart"](https://res.cloudinary.com/demo/image/upload/a)');
    // A pipe inside a cell must not split the row.
    expect(body).toMatch(/\| Name +\| A\\\|B +\|/);
    expect(body).not.toContain("<script>");
  });

  it("writes a standalone, escaped HTML page", () => {
    const { body, contentType, filename } = exportArticle(source, "html");
    expect(contentType).toBe("text/html; charset=utf-8");
    expect(filename).toBe("Q3 plan  notes.html");
    expect(body.startsWith("<!doctype html>")).toBe(true);
    expect(body).toContain("<title>Q3 &lt;plan&gt; &amp; &quot;notes&quot;</title>");
    expect(body).toContain("Ada &lt;Admin&gt; · Updated October 17, 2026");
    expect(body).not.toContain("<script>");
    expect(body).toContain("Section &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(body).toContain(
      '<a target="_blank" rel="noopener noreferrer" href="https://example.com/?a=1&amp;b=2">',
    );
    expect(body).toContain(
      '<img src="https://res.cloudinary.com/demo/image/upload/a" alt="A &quot;chart&quot;"',
    );
    expect(body).toContain('<input type="checkbox" disabled checked aria-label="Done">');
    expect(body).not.toContain("<span/>");
    expect(body).toContain('<th colspan="1" rowspan="1"><p>A|B</p></th>');
  });

  it("keeps non-Latin titles in the UTF-8 filename and an ASCII fallback", () => {
    const file = exportArticle({ ...source, title: "سالانہ رپورٹ / 2026" }, "md");
    expect(file.filename).toBe("2026.md");
    expect(file.unicodeFilename).toBe("سالانہ رپورٹ  2026.md");
    expect(file.contentDisposition).toBe(
      `attachment; filename="2026.md"; filename*=UTF-8''${encodeURIComponent("سالانہ رپورٹ  2026.md")}`,
    );
    expect(file.contentDisposition).not.toMatch(/[\r\n]/);
    const tricky = exportArticle({ ...source, title: "it's (draft)*\r\n" }, "txt");
    expect(tricky.contentDisposition).toContain("filename*=UTF-8''it%27s%20%28draft%29.txt");
  });

  it("never cuts a character in half when shortening a long title", () => {
    // 79 letters put the emoji's two UTF-16 halves either side of the 80-character cut.
    const file = exportArticle({ ...source, title: `${"a".repeat(79)}🎉 launch` }, "txt");
    expect(file.unicodeFilename).toBe(`${"a".repeat(79)}🎉.txt`);
    // The ASCII fallback drops the emoji; the cut lands on a space, which isn't kept.
    expect(file.filename).toBe(`${"a".repeat(79)}.txt`);
    expect(file.contentDisposition).toContain(`filename*=UTF-8''${"a".repeat(79)}%F0%9F%8E%89.txt`);
  });

  it("falls back to a safe filename", () => {
    expect(exportArticle({ ...source, title: "///" }, "md").filename).toBe("article.md");
  });
});
