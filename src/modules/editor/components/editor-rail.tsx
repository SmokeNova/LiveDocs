"use client";

import { MessageSquareIcon, XIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { EmptyState } from "@/common-components/feedback/empty-state";
import { SectionLabel } from "@/common-components/ui/section-label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/common-components/ui/tabs";
import { cn } from "@/lib/utils";

import { CommentThreadCard } from "./comment-thread-card";
import { InsightsPanel } from "./insights-panel";
import { useEditorRoom } from "../state/editor-room";

/**
 * The right rail. It takes the right margin rather than pushing the prose, so
 * the writing column never reflows when a thread opens or resolves.
 */
function EditorRail({ hasContent }: { hasContent: boolean }) {
  const {
    threads,
    showResolved,
    setShowResolved,
    railTab,
    setRailTab,
    setRailOpen,
    unresolvedCount,
  } = useEditorRoom();

  const visibleThreads = threads.filter((thread) => showResolved || !thread.resolved);

  return (
    <aside
      aria-label="Article panel"
      className={cn("bg-carbon border-graphite w-(--rail-width) shrink-0 overflow-y-auto border-l")}
    >
      <Tabs
        value={railTab}
        onValueChange={(value) => setRailTab(value as "comments" | "insights")}
        className="gap-0"
      >
        <div
          className={cn(
            "bg-carbon border-graphite sticky top-0 z-4 flex items-center gap-2",
            "border-b px-3 py-2.5",
          )}
        >
          <TabsList className="flex-1">
            <TabsTrigger value="comments" className="flex-1">
              Comments
              <span
                className={cn(
                  "text-micro grid h-4 min-w-4 place-items-center rounded-full px-1",
                  "font-strong tabular-nums",
                  railTab === "comments" ? "text-paper bg-white/16" : "text-fog bg-white/6",
                )}
              >
                {unresolvedCount}
              </span>
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex-1">
              Insights
            </TabsTrigger>
          </TabsList>

          <Button
            variant="subtle"
            size="icon-xs"
            aria-label="Close panel"
            onClick={() => setRailOpen(false)}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>

        <TabsContent value="comments">
          <div className="p-3">
            <div className="flex items-center gap-2 px-0.5 pb-2.5">
              <SectionLabel>{unresolvedCount} open</SectionLabel>
              <span className="flex-1" />
              <Button
                variant="subtle"
                size="sm"
                aria-pressed={showResolved}
                onClick={() => setShowResolved(!showResolved)}
                className={showResolved ? "text-mist bg-white/7" : undefined}
              >
                Show Resolved
              </Button>
            </div>

            {visibleThreads.length > 0 ? (
              <div className="flex flex-col gap-2">
                {visibleThreads.map((thread) => (
                  <CommentThreadCard key={thread.id} thread={thread} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={MessageSquareIcon}
                size="sm"
                title="No comments yet"
                description="Select text in the article and choose Add comment to start a thread."
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="insights">
          <InsightsPanel hasContent={hasContent} />
        </TabsContent>
      </Tabs>
    </aside>
  );
}

export { EditorRail };
