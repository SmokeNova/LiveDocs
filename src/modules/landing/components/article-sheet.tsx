"use client";

import {
  BoldIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  FileCodeIcon,
  FileTextIcon,
  GlobeIcon,
  Heading1Icon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  UnderlineIcon,
} from "lucide-react";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { PRESENCE_COLOR_CLASS } from "@/modules/collaboration/constants";
import type { PresenceColorIndex } from "@/modules/collaboration/types";
import {
  DEMO_OPENING,
  DEMO_PEOPLE,
  DEMO_REPLY,
  DEMO_SELECTION,
  DEMO_TITLE,
} from "@/modules/landing/constants";
import { useTypedText } from "@/modules/landing/state/use-typed-text";
import type { SheetState } from "@/modules/landing/types";
import { cn } from "@/lib/utils";

const ORDER: SheetState[] = ["draft", "invite", "together", "link", "download"];
const DESCRIPTION: Record<SheetState, string> = {
  draft: "An article titled “What the tide leaves behind”, with its first paragraph being written.",
  invite: "The share panel of the article, inviting Sam as an Editor.",
  together: "Sam’s named cursor continuing the paragraph while your cursor selects a phrase in it.",
  link: "The article with its public read-only link turned on.",
  download: "The article’s download menu: plain text, Markdown or HTML.",
};

const fade = (shown: boolean) =>
  cn(
    "transition-[opacity,translate] duration-(--duration-slow) ease-(--ease-out) motion-reduce:transition-none",
    shown ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0",
  );

/**
 * The landing page's one illustration: the real editor's chrome, drawn from the app's own tokens,
 * at one moment in an article's life. Each state keeps what earlier states added.
 */
export function ArticleSheet({
  state,
  animate = false,
  compact = false,
  className,
}: {
  state: SheetState;
  /** Types the active writer's text out instead of showing it finished. */
  animate?: boolean;
  /** Tighter spacing for the inline copies on narrow screens. */
  compact?: boolean;
  className?: string;
}) {
  const step = ORDER.indexOf(state);
  const opening = useTypedText(DEMO_OPENING, animate && state === "draft");
  const reply = useTypedText(DEMO_REPLY, animate && state === "together");
  const writing = (state === "draft" && !opening.done) || (state === "together" && !reply.done);
  const openingText = state === "draft" ? opening.typed : DEMO_OPENING;
  const replyText = state === "together" ? reply.typed : DEMO_REPLY;
  const samJoined = step >= 2;
  const words = `${DEMO_TITLE} ${openingText} ${samJoined ? replyText : ""}`
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <figure className={cn("relative", className)}>
      <figcaption className="sr-only">{DESCRIPTION[state]}</figcaption>
      <div
        aria-hidden="true"
        className="bg-carbon overflow-hidden rounded-2xl ring-1 ring-white/8 select-none"
      >
        <div className="flex h-12 items-center gap-3 border-b border-white/6 px-3.5 sm:px-4">
          <BrandMark size="sm" />
          <div className="min-w-0 flex-1 text-center">
            <p className="text-caption text-bone truncate font-medium">{DEMO_TITLE}</p>
            <p className="text-micro text-ash">{writing ? "Saving…" : "Saved"}</p>
          </div>
          <div className="flex -space-x-1">
            <Avatar initials="Y" colorIndex={DEMO_PEOPLE.you.colorIndex} />
            {samJoined ? <Avatar initials="S" colorIndex={DEMO_PEOPLE.sam.colorIndex} /> : null}
          </div>
          <span
            className={cn(
              "hidden size-7 place-items-center rounded-md sm:grid",
              state === "download" ? "text-bone bg-white/7" : "text-fog",
            )}
          >
            <DownloadIcon className="size-4" />
          </span>
          <span
            className={cn(
              "text-meta rounded-md px-2.5 py-1 font-medium ring-1 ring-inset",
              state === "invite" ? "text-bone bg-white/7 ring-white/12" : "text-mist ring-white/10",
            )}
          >
            Share
          </span>
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-(--duration-slow) ease-(--ease-out) motion-reduce:transition-none",
            step >= 3 ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            <div className="text-meta flex items-center gap-2.5 border-b border-white/6 px-3.5 py-2.5 sm:px-4">
              <GlobeIcon className="text-success size-3.5 shrink-0" />
              <span className="text-bone">Anyone with the link can read</span>
              <span className="text-ash hidden truncate font-mono sm:inline">/view/7f3c2a91</span>
              <span className="text-mist ml-auto flex shrink-0 items-center gap-1.5">
                <CopyIcon className="size-3.5" />
                Copy link
              </span>
            </div>
          </div>
        </div>

        <div className="text-fog flex h-10 items-center gap-0.5 border-b border-white/6 px-2.5 sm:px-3">
          <span className="text-caption text-mist flex items-center gap-1 rounded-md px-2 py-1 ring-1 ring-white/8 ring-inset">
            Text
            <ChevronDownIcon className="text-fog size-3.5" />
          </span>
          <span className="mx-1.5 h-4 w-px bg-white/8" />
          {[BoldIcon, ItalicIcon, UnderlineIcon, Heading1Icon, ListIcon, LinkIcon, ImageIcon].map(
            (Icon, index) => (
              <span
                key={index}
                className={cn("grid size-7 place-items-center", index > 3 && "max-sm:hidden")}
              >
                <Icon className="size-3.5" />
              </span>
            ),
          )}
          <span className="text-meta text-ash ml-auto tabular-nums">{words} words</span>
        </div>

        <div className={cn("bg-void", compact ? "p-2.5" : "p-3 sm:p-5")}>
          <div
            className={cn(
              "bg-sheet rounded-xl ring-1 ring-white/6 ring-inset",
              compact ? "px-5 pt-6 pb-8" : "px-6 pt-8 pb-10 sm:min-h-100 sm:px-10 sm:pt-10",
            )}
          >
            <p
              className={cn(
                "text-paper font-medium",
                compact ? "text-subheading" : "text-heading sm:text-heading-lg",
              )}
            >
              {DEMO_TITLE}
            </p>
            <p className="text-body-sm text-mist mt-4 leading-9 sm:mt-5">
              {state === "together" ? (
                <SelectedOpening colorIndex={DEMO_PEOPLE.you.colorIndex} />
              ) : (
                openingText
              )}
              {state === "draft" ? (
                <Caret name="You" colorIndex={DEMO_PEOPLE.you.colorIndex} />
              ) : null}
              {samJoined ? (
                <>
                  {" "}
                  {replyText}
                  {state === "together" ? (
                    <Caret name="Sam" colorIndex={DEMO_PEOPLE.sam.colorIndex} />
                  ) : null}
                </>
              ) : null}
            </p>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className={cn(
          "bg-obsidian shadow-panel absolute top-14 right-3 w-[min(19rem,calc(100%-1.5rem))] rounded-xl p-3.5 ring-1 ring-white/8 sm:right-4",
          fade(state === "invite"),
        )}
      >
        <p className="text-caption text-bone font-medium">Share this article</p>
        <div className="mt-3 flex gap-1.5">
          <span className="text-caption text-mist flex h-8 min-w-0 flex-1 items-center justify-between rounded-lg bg-white/2 px-2.5 ring-1 ring-white/10 ring-inset">
            <span className="truncate">sam@example.com</span>
            <span className="text-fog flex shrink-0 items-center gap-0.5">
              Editor
              <ChevronDownIcon className="size-3" />
            </span>
          </span>
          <span className="text-caption text-bone grid h-8 place-items-center rounded-lg bg-white/7 px-3 font-medium">
            Invite
          </span>
        </div>
        <ul className="mt-3.5 grid gap-2.5 border-t border-white/6 pt-3">
          <Person initials="Y" colorIndex={DEMO_PEOPLE.you.colorIndex} name="You" note="Owner" />
          <Person
            initials="S"
            colorIndex={DEMO_PEOPLE.sam.colorIndex}
            name="Sam"
            note="Invitation sent"
            role="Editor"
          />
        </ul>
      </div>

      <div
        aria-hidden="true"
        className={cn(
          "bg-obsidian shadow-menu absolute top-12 right-14 w-52 rounded-xl p-1.5 ring-1 ring-white/8 max-sm:right-3",
          fade(state === "download"),
        )}
      >
        <p className="text-micro text-ash px-2 pt-1 pb-1.5">Download</p>
        {[
          { icon: FileTextIcon, label: "Plain text", ext: ".txt" },
          { icon: FileTextIcon, label: "Markdown", ext: ".md" },
          { icon: FileCodeIcon, label: "HTML", ext: ".html" },
        ].map(({ icon: Icon, label, ext }, index) => (
          <span
            key={label}
            className={cn(
              "text-caption flex items-center gap-2.5 rounded-lg px-2 py-1.5",
              index === 1 ? "text-bone bg-white/5" : "text-mist",
            )}
          >
            <Icon className="text-fog size-3.5" />
            {label}
            <span className="text-ash text-label ml-auto font-mono">{ext}</span>
          </span>
        ))}
      </div>
    </figure>
  );
}

function SelectedOpening({ colorIndex }: { colorIndex: PresenceColorIndex }) {
  const [before, after] = DEMO_OPENING.split(DEMO_SELECTION);
  return (
    <>
      {before}
      <span className={cn(PRESENCE_COLOR_CLASS[colorIndex], "rounded-xs bg-(--presence)/24")}>
        {DEMO_SELECTION}
      </span>
      <Caret name="You" colorIndex={colorIndex} />
      {after}
    </>
  );
}

function Caret({ name, colorIndex }: { name: string; colorIndex: PresenceColorIndex }) {
  return (
    <span
      className={cn(
        PRESENCE_COLOR_CLASS[colorIndex],
        "relative -mx-px border-l-2 border-(--presence)",
      )}
    >
      <span className="text-label text-void absolute -top-4 -left-0.5 rounded-sm rounded-bl-none bg-(--presence) px-1.5 py-0.5 leading-none font-medium whitespace-nowrap">
        {name}
      </span>
    </span>
  );
}

function Avatar({ initials, colorIndex }: { initials: string; colorIndex: PresenceColorIndex }) {
  return (
    <span
      className={cn(
        PRESENCE_COLOR_CLASS[colorIndex],
        "text-micro text-bone bg-obsidian grid size-6 place-items-center rounded-full font-medium",
        "shadow-[0_0_0_1.5px_var(--color-carbon),0_0_0_3px_var(--presence)]",
      )}
    >
      {initials}
    </span>
  );
}

function Person({
  initials,
  colorIndex,
  name,
  note,
  role,
}: {
  initials: string;
  colorIndex: PresenceColorIndex;
  name: string;
  note: string;
  role?: string;
}) {
  return (
    <li className="flex items-center gap-2.5">
      <Avatar initials={initials} colorIndex={colorIndex} />
      <span className="min-w-0 flex-1">
        <span className="text-caption text-bone block leading-tight">{name}</span>
        <span className="text-micro text-ash block">{note}</span>
      </span>
      {role ? (
        <span className="text-meta text-fog flex items-center gap-0.5">
          {role}
          <ChevronDownIcon className="size-3" />
        </span>
      ) : null}
    </li>
  );
}
