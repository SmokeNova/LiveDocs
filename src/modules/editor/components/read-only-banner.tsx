"use client";

import { Button } from "@/common-components/ui/button";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { cn } from "@/lib/utils";

/**
 * Read-only changes the chrome, never the content — the prose keeps full
 * contrast so the article stays the brightest thing on screen.
 */
function ReadOnlyBanner({ canComment = false }: { canComment?: boolean }) {
  const { notify } = useWorkspaceChrome();

  return (
    <div
      className={cn(
        "border-graphite flex h-8 shrink-0 items-center justify-between border-b bg-white/2 px-4",
      )}
    >
      <p className="text-meta text-fog">
        {canComment ? "You can comment but not edit" : "You have view access"}
      </p>
      <Button variant="subtle" size="sm" onClick={() => notify("Edit access requested")}>
        Request Edit Access
      </Button>
    </div>
  );
}

export { ReadOnlyBanner };
