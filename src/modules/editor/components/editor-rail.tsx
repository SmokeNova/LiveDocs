"use client";
import * as React from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/common-components/ui/sheet";
import { InsightsPanel, type InsightDetail } from "./insights-panel";
import type { Insights } from "@/modules/editor/types";
import { cn } from "@/lib/utils";

function useMedia(query: string) {
  const [matches, setMatches] = React.useState(false);
  React.useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Insights: a docked rail on desktop, a side sheet on tablets and a bottom sheet on phones. */
export function EditorRail({
  open,
  onOpenChange,
  insights,
  onHeadingClick,
  readOnly = false,
  activeHeading,
  details,
  belowToolbar = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  insights: Insights;
  onHeadingClick: (index: number) => void;
  readOnly?: boolean;
  activeHeading?: number;
  details?: InsightDetail[];
  /** The rail starts under the formatting toolbar when there is one. */
  belowToolbar?: boolean;
}) {
  const desktop = useMedia("(min-width: 1024px)");
  const tablet = useMedia("(min-width: 768px)");
  const description = readOnly ? "The article at a glance." : "Your writing at a glance, live.";
  const panel = (
    <InsightsPanel
      insights={insights}
      onHeadingClick={onHeadingClick}
      readOnly={readOnly}
      activeHeading={activeHeading}
      details={details}
    />
  );
  if (desktop)
    return open ? (
      <aside
        id="editor-insights"
        aria-label="Article insights"
        className={cn(
          "bg-carbon border-graphite absolute right-0 bottom-0 w-(--rail-width) overflow-y-auto border-l",
          "animate-in fade-in-0 slide-in-from-right-4 duration-(--duration-base) ease-(--ease-out)",
          "motion-reduce:animate-none",
          "pb-16",
          belowToolbar ? "top-(--toolbar-height)" : "top-0",
        )}
      >
        <div className="bg-carbon border-graphite-soft sticky top-0 z-10 flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="text-body-sm text-bone font-medium">Insights</h2>
            <p className="text-meta text-ash">{description}</p>
          </div>
          <Button
            variant="subtle"
            size="icon-sm"
            aria-label="Close insights"
            onClick={() => onOpenChange(false)}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        {panel}
      </aside>
    ) : null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent id="editor-insights" side={tablet ? "right" : "bottom"}>
        <SheetHeader className="border-graphite-soft border-b">
          <SheetTitle>Insights</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto pb-[max(64px,env(safe-area-inset-bottom))]">
          {panel}
        </div>
      </SheetContent>
    </Sheet>
  );
}
