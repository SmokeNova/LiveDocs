import { SkipLink } from "@/common-components/a11y/skip-link";
import { AppTopBar } from "@/modules/shell/components/app-top-bar";
import { WorkspaceChrome } from "@/modules/shell/components/workspace-chrome";
import { getAccount } from "@/modules/account/data/account";
import { cn } from "@/lib/utils";

/**
 * Every signed-in screen shares this layout, so the header, palette, toasts and query cache stay
 * mounted when moving between the article list, settings and an article. The editor's own layout
 * marks its `<main>`, and the frame then holds it to the viewport so the document scrolls inside.
 */
export default async function WorkspaceLayout({ children }: LayoutProps<"/">) {
  const account = await getAccount();
  return (
    <WorkspaceChrome account={account}>
      <div
        className={cn(
          "flex flex-1 flex-col",
          "has-[>main[data-layout=editor]]:h-dvh has-[>main[data-layout=editor]]:flex-none has-[>main[data-layout=editor]]:overflow-hidden",
        )}
      >
        <SkipLink />
        <AppTopBar />
        {children}
      </div>
    </WorkspaceChrome>
  );
}
