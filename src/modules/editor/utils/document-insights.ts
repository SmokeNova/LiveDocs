import type { JSONContent } from "@tiptap/core";

export function documentInsights(content: JSONContent) {
  let paragraphs = 0;
  let links = 0;
  let codeBlocks = 0;
  let images = 0;
  const outline: { text: string; level: number; index: number }[] = [];
  const chunks: string[] = [];
  const textOf = (node: JSONContent): string =>
    node.type === "hardBreak" ? "\n" : (node.text ?? (node.content ?? []).map(textOf).join(""));
  function walk(node: JSONContent) {
    if (node.type === "paragraph") paragraphs++;
    if (node.type === "codeBlock") codeBlocks++;
    if (node.type === "image") images++;
    // A formatting boundary can split one link into multiple adjacent text nodes.
    let previousLink: string | null = null;
    for (const child of node.content ?? []) {
      const href = child.marks?.find((mark) => mark.type === "link")?.attrs?.href;
      const currentLink = typeof href === "string" ? href : null;
      if (currentLink && currentLink !== previousLink) links++;
      previousLink = currentLink;
    }
    if (node.type === "heading")
      outline.push({
        text: textOf(node),
        level: Number(node.attrs?.level ?? 1),
        index: outline.length,
      });
    if (["paragraph", "heading", "codeBlock"].includes(node.type ?? "")) chunks.push(textOf(node));
    for (const child of node.content ?? []) walk(child);
  }
  walk(content);
  const text = chunks.join("\n");
  const words = text.trim() ? text.trim().split(/\s+/u).length : 0;
  return {
    text,
    words,
    paragraphs,
    headings: outline.length,
    links,
    codeBlocks,
    images,
    characters: Array.from(text).length,
    readingMinutes: words ? Math.max(1, Math.ceil(words / 200)) : 0,
    outline,
  };
}
