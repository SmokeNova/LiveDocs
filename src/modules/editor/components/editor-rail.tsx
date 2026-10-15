"use client";
import * as React from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/common-components/ui/dialog";
import { InsightsPanel } from "./insights-panel";
import type { Insights } from "@/modules/editor/types";
import { cn } from "@/lib/utils";

export function EditorRail({
  open,
  onOpenChange,
  insights,
  onHeadingClick,
  readOnly = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  insights: Insights;
  onHeadingClick: (index: number) => void;
  readOnly?: boolean;
}) {
  const [desktop, setDesktop] = React.useState(false);
  React.useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  if (desktop)
    return open ? (
      <aside
        id="editor-insights"
        aria-label="Article insights"
        className={cn(
          "bg-carbon border-graphite absolute right-0 bottom-0 w-(--rail-width) overflow-y-auto border-l",
          readOnly ? "top-0" : "top-(--toolbar-height)",
        )}
      >
        <div className="bg-carbon border-graphite-soft sticky top-0 z-10 flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-body-sm text-bone font-medium">Insights</h2>
          <Button
            variant="subtle"
            size="icon-sm"
            aria-label="Close insights"
            onClick={() => onOpenChange(false)}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        <InsightsPanel insights={insights} onHeadingClick={onHeadingClick} readOnly={readOnly} />
      </aside>
    ) : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        id="editor-insights"
        className="max-h-[calc(100dvh-48px)] overflow-y-auto p-0 motion-reduce:animate-none"
      >
        <DialogTitle className="px-6 pt-6">Insights</DialogTitle>
        <InsightsPanel insights={insights} onHeadingClick={onHeadingClick} readOnly={readOnly} />
      </DialogContent>
    </Dialog>
  );
}
