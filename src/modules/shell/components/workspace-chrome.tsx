"use client";

import * as React from "react";

import { TooltipProvider } from "@/common-components/ui/tooltip";

import { CommandPalette } from "./command-palette";
import { ToastViewport } from "./toast-viewport";
import { WorkspaceChromeProvider } from "../state/workspace-chrome";

/**
 * Everything that must exist on every authenticated screen: the tooltip
 * provider, the ⌘K palette, and the toast viewport. Both the app shell and the
 * editor mount this, so the palette works from either.
 */
function WorkspaceChrome({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceChromeProvider>
      <TooltipProvider>
        {children}
        <CommandPalette />
        <ToastViewport />
      </TooltipProvider>
    </WorkspaceChromeProvider>
  );
}

export { WorkspaceChrome };
