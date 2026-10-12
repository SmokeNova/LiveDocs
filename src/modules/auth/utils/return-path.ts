/** Only workspace URLs on this origin can be an authentication destination. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/articles";
  }
  try {
    const url = new URL(value, "https://livedocs.invalid");
    if (url.origin !== "https://livedocs.invalid") return "/articles";
    if (
      url.pathname !== "/settings" &&
      url.pathname !== "/articles" &&
      !/^\/invitations\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        url.pathname,
      ) &&
      !url.pathname.startsWith("/articles/")
    ) {
      return "/articles";
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return "/articles";
  }
}
