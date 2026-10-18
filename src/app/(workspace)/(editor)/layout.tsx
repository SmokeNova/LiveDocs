/**
 * The full-height article workspace. `data-layout` tells the shared frame to fit the viewport, so
 * the document scrolls inside the page instead of the window.
 */
export default function EditorLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main-content" data-layout="editor" className="flex min-h-0 flex-1 flex-col">
      {children}
    </main>
  );
}
