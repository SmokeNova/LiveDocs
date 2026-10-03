import { SkipLink } from "@/common-components/a11y/skip-link";
import { AppTopBar } from "@/modules/shell/components/app-top-bar";
import { WorkspaceChrome } from "@/modules/shell/components/workspace-chrome";
import { getAccount } from "@/modules/account/data/account";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const account = await getAccount();
  return (
    <WorkspaceChrome account={account}>
      <SkipLink />
      <AppTopBar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-(--page-max-width) flex-1 scroll-mt-20 px-4 pt-8 pb-24 sm:px-8 sm:pt-10"
      >
        {children}
        <p className="text-meta text-ash mt-6">
          Workspace preview · Articles, sharing and collaboration still use demo data.
        </p>
      </main>
    </WorkspaceChrome>
  );
}
