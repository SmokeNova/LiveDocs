/** The article list and settings: a centred page that scrolls with the window. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-(--page-max-width) flex-1 scroll-mt-20 px-4 pt-8 pb-24 sm:px-8 sm:pt-10"
    >
      {children}
    </main>
  );
}
