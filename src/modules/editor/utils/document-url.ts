export function safeDocumentUrl(value: unknown, image = false): boolean {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return (image ? ["https:"] : ["https:", "http:", "mailto:", "tel:"]).includes(url.protocol);
  } catch {
    return false;
  }
}
