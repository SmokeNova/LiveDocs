"use client";

import type * as React from "react";
import { BarChart3Icon } from "lucide-react";

import { EmptyState } from "@/common-components/feedback/empty-state";
import { SectionLabel } from "@/common-components/ui/section-label";
import { Surface } from "@/common-components/ui/surface";
import { PRESENCE_COLOR_CLASS } from "@/modules/collaboration/constants";
import { FIXTURE_NOW } from "@/modules/articles/data/articles";
import { formatCount, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import { ACTIVITY, CONTRIBUTIONS, DOCUMENT_STATS, OUTLINE, WORD_TARGET } from "../data/room";

/**
 * Bar widths are genuinely data-driven, so the percentage is handed to CSS as
 * a custom property and the utility stays in Tailwind (`w-(--fill)`). This is
 * the only place the design uses an inline style, and it carries a value, not
 * a rule.
 */
function fillWidth(percentage: number) {
  return { "--fill": `${percentage}%` } as React.CSSProperties;
}

function InsightsPanel({ hasContent }: { hasContent: boolean }) {
  if (!hasContent) {
    return (
      <EmptyState
        icon={BarChart3Icon}
        size="sm"
        title="Nothing to measure yet"
        description="Structure, length and contributions appear as soon as you start writing."
      />
    );
  }

  const targetPercentage = Math.round((WORD_TARGET.current / WORD_TARGET.target) * 100);

  return (
    <div className="flex flex-col gap-2.5 p-3">
      <Surface level="panel" padding="sm">
        <div className="flex items-center justify-between">
          <SectionLabel>Overview</SectionLabel>
          <span className="text-label text-fog inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="bg-success size-[5px] rounded-full shadow-[0_0_8px_0_--alpha(var(--color-success)/80%)]"
            />
            Saved
          </span>
        </div>

        <dl className="mt-2.5 grid grid-cols-3 gap-1.5">
          {DOCUMENT_STATS.map((stat) => (
            <div key={stat.key} className="border-graphite rounded-lg border bg-white/2 p-2">
              <dd className="text-paper font-mono text-sm tracking-[-0.013em] tabular-nums">
                {stat.value}
              </dd>
              <dt className="text-ash mt-1 text-[9px] font-medium tracking-[0.07em] uppercase">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>

        <div className="text-label text-fog mt-3.5 flex items-center justify-between">
          <span>Length target</span>
          <span className="text-ash font-mono tabular-nums">
            {formatCount(WORD_TARGET.current)} / {formatCount(WORD_TARGET.target)}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={WORD_TARGET.current}
          aria-valuemin={0}
          aria-valuemax={WORD_TARGET.target}
          aria-label="Length target"
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5"
        >
          <div
            style={fillWidth(targetPercentage)}
            className={cn(
              "from-violet-sink to-violet-pale h-full w-(--fill) rounded-full bg-linear-to-r",
              "shadow-[0_0_14px_-1px_--alpha(var(--color-violet)/95%)]",
            )}
          />
        </div>
      </Surface>

      <Surface level="panel" padding="sm">
        <div className="flex items-center justify-between">
          <SectionLabel>Structure</SectionLabel>
          <span className="text-label text-ash">{OUTLINE.length} headings</span>
        </div>

        <nav aria-label="Article outline" className="mt-2 flex flex-col gap-px">
          {OUTLINE.map((item) => (
            <a
              key={item.id}
              href="#"
              className={cn(
                "flex items-center gap-2 rounded-md p-1.5",
                "hover:bg-violet/9 transition-colors duration-(--duration-instant)",
                item.depth > 0 && "ml-4.5",
              )}
            >
              <span
                className={cn(
                  "shrink-0 rounded-sm px-1 py-0.5 font-mono text-[9px] font-medium",
                  item.depth === 0 ? "bg-violet/18 text-violet-tint" : "text-fog bg-white/5",
                )}
              >
                {item.tag}
              </span>
              <span
                className={cn(
                  "text-meta min-w-0 flex-1 truncate",
                  item.depth === 0 ? "text-paper" : "text-mist",
                )}
              >
                {item.text}
              </span>
              <span className="text-ash shrink-0 font-mono text-[10px] tabular-nums">
                {item.words}w
              </span>
            </a>
          ))}
        </nav>
      </Surface>

      <Surface level="panel" padding="sm">
        <div className="flex items-center justify-between">
          <SectionLabel>Contributions</SectionLabel>
          <span className="text-label text-ash">this version</span>
        </div>

        <ul className="mt-3 flex flex-col gap-3">
          {CONTRIBUTIONS.map(({ person, percentage, isSelf }) => (
            <li
              key={person.id}
              className={cn(
                "grid grid-cols-[22px_minmax(0,1fr)_34px] items-center gap-2.5",
                isSelf
                  ? "[--presence:var(--color-violet)]"
                  : PRESENCE_COLOR_CLASS[person.colorIndex],
              )}
            >
              <span
                className={cn(
                  "bg-graphite text-mist grid size-5.5 place-items-center rounded-full",
                  "font-strong text-[8px] shadow-[0_0_0_1.5px_var(--presence)]",
                )}
              >
                {person.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </span>
              <span className="min-w-0">
                <span className="text-meta text-mist block truncate">{person.name}</span>
                <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/5">
                  <span
                    style={fillWidth(percentage)}
                    className={cn(
                      "block h-full w-(--fill) rounded-full bg-(--presence)",
                      "shadow-[0_0_8px_-1px_var(--presence)]",
                    )}
                  />
                </span>
              </span>
              <span className="text-label text-fog text-right font-mono tabular-nums">
                {percentage}%
              </span>
            </li>
          ))}
        </ul>
      </Surface>

      <Surface level="panel" padding="sm">
        <SectionLabel>Recent activity</SectionLabel>

        <ul className="mt-3 flex flex-col gap-3">
          {ACTIVITY.map((entry) => (
            <li
              key={entry.id}
              className={cn(
                "grid grid-cols-[6px_minmax(0,1fr)] items-start gap-2.5",
                entry.colorIndex
                  ? PRESENCE_COLOR_CLASS[entry.colorIndex]
                  : "[--presence:var(--color-ash)]",
              )}
            >
              <span
                aria-hidden="true"
                className="mt-1.5 size-1.5 rounded-full bg-(--presence) shadow-[0_0_8px_-1px_var(--presence)]"
              />
              <span className="min-w-0">
                <span className="text-meta text-fog block leading-normal">
                  <span className="text-mist font-medium">{entry.actor}</span>
                  {entry.action}
                  {entry.target ? <span className="text-violet-bright">{entry.target}</span> : null}
                </span>
                <span className="text-label text-ash mt-0.5 block">
                  {formatRelativeTime(entry.at, FIXTURE_NOW)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Surface>
    </div>
  );
}

export { InsightsPanel };
