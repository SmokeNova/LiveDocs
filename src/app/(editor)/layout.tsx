import { SkipLink } from "@/common-components/a11y/skip-link";
import { AppTopBar } from "@/modules/shell/components/app-top-bar";
import { WorkspaceChrome } from "@/modules/shell/components/workspace-chrome";
import { getAccount } from "@/modules/account/data/account";

export default async function EditorLayout({ children }: LayoutProps<"/">) {
  const account = await getAccount();
  return (
    <WorkspaceChrome account={account}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <SkipLink />
        <AppTopBar />
        <main id="main-content" className="flex min-h-0 flex-1 flex-col">
          {children}
        </main>
      </div>
    </WorkspaceChrome>
  );
}
