"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3Icon,
  ChevronRightIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  Share2Icon,
} from "lucide-react";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { Button } from "@/common-components/ui/button";
import { AvatarStack } from "@/modules/collaboration/components/avatar-stack";
import { InboxMenu } from "@/modules/shell/components/inbox-menu";
import { useAccount } from "@/modules/account/components/account-provider";
import { accountPerson } from "@/modules/account/data/account-person";
import { cn } from "@/lib/utils";

import { COLLABORATORS } from "../data/room";
import { ShareArticleDialog } from "./share-article-dialog";
import { useEditorRoom } from "../state/editor-room";

type EditorTopBarProps = {
  title: string;
  /** Presence is a prop so the design can be reviewed with it on and off. */
  showPresence: boolean;
};

function EditorTopBar({ title, showPresence }: EditorTopBarProps) {
  const self = accountPerson(useAccount());
  const { railOpen, railTab, setRailOpen, setRailTab, openInsights, unresolvedCount } =
    useEditorRoom();
  const [shareOpen, setShareOpen] = React.useState(false);

  const livePeople = COLLABORATORS.filter((entry) => entry.live).map((entry) => entry.person);
  const insightsActive = railOpen && railTab === "insights";

  return (
    <header
      className={cn(
        "bg-carbon bg-surface-wash border-graphite z-20 flex h-(--topbar-height) shrink-0 items-center",
        "justify-between gap-2 border-b px-3 sm:gap-4 sm:px-4",
      )}
    >
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <BrandMark size="sm" />
        <Button variant="subtle" size="sm" nativeButton={false} render={<Link href="/articles" />}>
          Articles
        </Button>
        <ChevronRightIcon
          aria-hidden="true"
          className="text-ash hidden size-2.5 shrink-0 sm:block"
        />
        <h1 className="text-caption text-mist hidden max-w-[320px] truncate sm:block">{title}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {showPresence && livePeople.length > 0 ? (
          <AvatarStack
            people={livePeople}
            self={self}
            surface="carbon"
            className="mr-1 hidden sm:flex"
          />
        ) : null}

        <Button
          variant="accent-ghost"
          aria-label="Share article"
          onClick={() => setShareOpen(true)}
        >
          <Share2Icon aria-hidden="true" />
          <span className="hidden sm:inline">Share</span>
        </Button>

        <Button
          variant="subtle"
          size="icon"
          aria-label="Article insights"
          aria-pressed={insightsActive}
          onClick={openInsights}
          className={insightsActive ? "bg-signal/14 text-signal-tint" : undefined}
        >
          <BarChart3Icon aria-hidden="true" />
        </Button>

        <Button
          variant="subtle"
          size="icon"
          className="relative"
          aria-label={`Toggle comments, ${unresolvedCount} open`}
          aria-pressed={railOpen && railTab === "comments"}
          onClick={() => {
            if (railOpen && railTab === "comments") {
              setRailOpen(false);
              return;
            }
            setRailTab("comments");
            setRailOpen(true);
          }}
        >
          <MessageSquareIcon aria-hidden="true" />
          {unresolvedCount > 0 ? (
            <span
              className={cn(
                "from-signal-glint to-signal-sink shadow-count absolute top-px right-px grid",
                "text-void h-[15px] min-w-[15px] place-items-center rounded-full",
                "font-strong bg-linear-to-b px-[3px] text-[9px] leading-none tabular-nums",
              )}
            >
              {unresolvedCount}
            </span>
          ) : null}
        </Button>

        <InboxMenu indicator="dot" />

        <Button variant="subtle" size="icon" aria-label="More article actions">
          <MoreHorizontalIcon aria-hidden="true" />
        </Button>
      </div>

      <ShareArticleDialog articleTitle={title} open={shareOpen} onOpenChange={setShareOpen} />
    </header>
  );
}

export { EditorTopBar };
