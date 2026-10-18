"use client";

import * as React from "react";

import { TooltipProvider } from "@/common-components/ui/tooltip";
import { AccountProvider } from "@/modules/account/components/account-provider";
import type { Account } from "@/modules/account/types";
import { ArticleQueryProvider } from "@/modules/articles/components/article-query-provider";

import { CommandPalette } from "./command-palette";
import { SessionToasts } from "./session-toasts";
import { ToastViewport } from "./toast-viewport";
import { HeaderSlotsProvider } from "../state/header-slots";
import { WorkspaceChromeProvider } from "../state/workspace-chrome";

/**
 * Everything that must exist on every authenticated screen: the tooltip
 * provider, the ⌘K palette, the toast viewport and the query cache. The shared
 * `(workspace)` layout mounts it once, so toasts, the cache and the inbox
 * survive moving between the article list, settings and an article.
 */
function WorkspaceChrome({ children, account }: { children: React.ReactNode; account: Account }) {
  return (
    <ArticleQueryProvider key={account.id}>
      <AccountProvider account={account}>
        <WorkspaceChromeProvider>
          <HeaderSlotsProvider>
            <TooltipProvider>
              {children}
              <CommandPalette />
              <ToastViewport />
              <SessionToasts />
            </TooltipProvider>
          </HeaderSlotsProvider>
        </WorkspaceChromeProvider>
      </AccountProvider>
    </ArticleQueryProvider>
  );
}

export { WorkspaceChrome };
