/** Articles one account can own. Shared articles don't count; deleting one frees a slot. */
export const MAX_ARTICLES = 20;
/** Why New Article is unavailable at the limit (list button and palette). */
export const ARTICLE_LIMIT_HINT = `You’ve used all ${MAX_ARTICLES} articles. Delete one to make room for a new one.`;
export const MAX_DOCUMENT_BYTES = 256 * 1024;
export const MAX_REQUEST_BYTES = 300 * 1024;
export const EMPTY_DOCUMENT = { type: "doc", content: [{ type: "paragraph" }] };

/** Download formats, in menu order. The server reads `?format=`; TXT stays the default. */
export const EXPORT_FORMATS = [
  { id: "txt", label: "Plain text", extension: "txt", mime: "text/plain" },
  { id: "md", label: "Markdown", extension: "md", mime: "text/markdown" },
  { id: "html", label: "HTML", extension: "html", mime: "text/html" },
] as const;
