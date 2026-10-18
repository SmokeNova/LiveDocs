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

// RFC 5987: percent-encode everything outside the attr-char set, including ' ( ) *.
const encodeHeaderValue = (value: string) =>
  encodeURIComponent(value).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );

/** The file body, type and header-safe filenames for one download format. */
export function exportArticle(source: ExportSource, format: ExportFormat) {
  const { extension, mime } = EXPORT_FORMATS.find((entry) => entry.id === format)!;
  const name =
    source.title
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9 _-]/g, "")
      .trim()
      .slice(0, 80)
      .trim() || "article";
  // Titles in any script keep their name; `filename` stays the ASCII fallback for old clients.
  // Cut by characters, not UTF-16 units: half an emoji would make `encodeURIComponent` throw.
  const unicodeName =
    Array.from(
      source.title
        .normalize("NFC")
        .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, "")
        .trim(),
    )
      .slice(0, 80)
      .join("")
      .trim() || name;
  const filename = `${name}.${extension}`;
  const unicodeFilename = `${unicodeName}.${extension}`;
  return {
    body: writers[format](source),
    contentType: `${mime}; charset=utf-8`,
    filename,
    unicodeFilename,
    contentDisposition: `attachment; filename="${filename}"; filename*=UTF-8''${encodeHeaderValue(unicodeFilename)}`,
  };
}
