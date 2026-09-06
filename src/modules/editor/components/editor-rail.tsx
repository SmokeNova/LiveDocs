"use client";

import { MessageSquareIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { EmptyState } from "@/common-components/feedback/empty-state";
import { SectionLabel } from "@/common-components/ui/section-label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/common-components/ui/tabs";
import { cn } from "@/lib/utils";

import { CommentThreadCard } from "./comment-thread-card";
import { InsightsPanel } from "./insights-panel";
import { useEditorRoom } from "../state/editor-room";

/**
 * The right rail sits beside the document on larger screens and becomes a
 * drawer on narrow screens so the writing surface is never squeezed away.
 */
function EditorRail({ hasContent }: { hasContent: boolean }) {
  const { threads, showResolved, setShowResolved, railTab, setRailTab, unresolvedCount } =
    useEditorRoom();

  const visibleThreads = threads.filter((thread) => showResolved || !thread.resolved);

  return (
    <aside
      id="editor-rail"
      aria-label="Article panel"
      className={cn(
        "bg-carbon border-graphite shadow-panel absolute inset-y-0 right-0 z-20",
        "w-[calc(100%_-_2rem)] max-w-(--rail-width) overflow-y-auto border-l",
        "md:static md:z-auto md:w-(--rail-width) md:shrink-0 md:shadow-none",
      )}
    >
      <Tabs
        value={railTab}
        onValueChange={(value) => setRailTab(value as "comments" | "insights")}
        className="gap-0"
      >
        <div className="bg-carbon border-graphite sticky top-0 z-4 flex items-center border-b py-2.5 pr-3 pl-5">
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
