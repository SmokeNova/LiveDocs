import { documentInsights } from "@/modules/editor/utils/document-insights";
import type { ExportSource } from "@/modules/articles/types";

/** Plain text: the title, a blank line, then the document's text. Images and formatting drop. */
export function toText({ title, content }: ExportSource) {
  return `${title}\n\n${documentInsights(content).text}\n`;
}
