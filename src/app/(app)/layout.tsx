import { SkipLink } from "@/common-components/a11y/skip-link";
import { AppTopBar } from "@/modules/shell/components/app-top-bar";
import { WorkspaceChrome } from "@/modules/shell/components/workspace-chrome";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <WorkspaceChrome>
      <SkipLink />
      <AppTopBar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-(--page-max-width) flex-1 scroll-mt-16 px-6 pt-10 pb-24"
      >
        {children}
      </main>
    </WorkspaceChrome>
  );
}
