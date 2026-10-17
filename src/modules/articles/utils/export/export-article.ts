import { EXPORT_FORMATS } from "@/modules/articles/constants";
import type { ExportFormat, ExportSource } from "@/modules/articles/types";
import { toHtml } from "./to-html";
import { toMarkdown } from "./to-markdown";
import { toText } from "./to-text";

const writers: Record<ExportFormat, (source: ExportSource) => string> = {
  txt: toText,
  md: toMarkdown,
  html: toHtml,
};

/** The file body, type and a header-safe filename for one download format. */
export function exportArticle(source: ExportSource, format: ExportFormat) {
  const { extension, mime } = EXPORT_FORMATS.find((entry) => entry.id === format)!;
  const name =
    source.title
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9 _-]/g, "")
      .trim()
      .slice(0, 80) || "article";
  return {
    body: writers[format](source),
    contentType: `${mime}; charset=utf-8`,
    filename: `${name}.${extension}`,
  };
}
