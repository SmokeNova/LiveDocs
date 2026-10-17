"use client";
import type * as React from "react";
import { Clock3Icon, ImageIcon, Link2Icon, ListTreeIcon, SquareCodeIcon } from "lucide-react";
import type { Insights } from "@/modules/editor/types";
import { cn } from "@/lib/utils";

export type InsightDetail = { label: string; value: React.ReactNode };

const LEVELS = [
  { level: 1, swatch: "bg-signal", marker: "bg-signal" },
  { level: 2, swatch: "bg-signal/55", marker: "bg-signal/60" },
  { level: 3, swatch: "bg-signal/25", marker: "bg-fog/50" },
] as const;

const card = "rounded-xl bg-white/2 p-4 ring-1 ring-white/7 ring-inset";

export function InsightsPanel({
  insights,
  onHeadingClick,
  readOnly = false,
  activeHeading = -1,
  details = [],
}: {
  insights: Insights;
  onHeadingClick: (index: number) => void;
  readOnly?: boolean;
  /** The outline entry being read, from the editor's scroll position. */
  activeHeading?: number;
  details?: InsightDetail[];
}) {
  const levels = LEVELS.map((entry) => ({
    ...entry,
    count: insights.outline.filter((heading) => heading.level === entry.level).length,
  }));
  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5">
      <Overview insights={insights} />

      <section aria-labelledby="insights-structure" className={card}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="insights-structure" className="text-caption text-bone font-medium">
            Structure
          </h3>
          <p className="text-meta text-ash tabular-nums">
            {insights.headings} {insights.headings === 1 ? "heading" : "headings"}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full bg-white/6"
        >
          {insights.headings
            ? levels.map(({ level, count, swatch }) =>
                count ? (
                  <span
                    key={level}
                    style={
                      { "--share": `${(count / insights.headings) * 100}%` } as React.CSSProperties
                    }
                    className={cn(
                      "h-full w-(--share) first:rounded-l-full last:rounded-r-full",
                      swatch,
                    )}
                  />
                ) : null,
              )
            : null}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {levels.map(({ level, count, swatch }) => (
            <div key={level} className="flex items-center gap-2">
              <span aria-hidden="true" className={cn("size-2 rounded-xs", swatch)} />
              <dt className="text-meta text-fog">H{level}</dt>
              <dd
                className={cn(
                  "text-caption font-medium tabular-nums",
                  count ? "text-bone" : "text-ash",
                )}
              >
                {count}
              </dd>
            </div>
          ))}
        </dl>
        <dl className="border-graphite-soft mt-4 grid grid-cols-3 gap-2 border-t pt-3">
          {[
            { label: "Links", count: insights.links, icon: Link2Icon },
            { label: "Code", count: insights.codeBlocks, icon: SquareCodeIcon },
            { label: "Images", count: insights.images, icon: ImageIcon },
          ].map(({ label, count, icon: Icon }) => (
            <div key={label} className="flex min-w-0 items-center gap-1.5">
              <Icon aria-hidden="true" className="text-ash size-3.5 shrink-0" />
              <dt className="text-meta text-fog truncate">{label}</dt>
              <dd className="text-caption text-bone ml-auto font-medium tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="insights-outline" className={card}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="insights-outline" className="text-caption text-bone font-medium">
            Outline
          </h3>
          {insights.outline.length ? <p className="text-meta text-ash">Select to jump</p> : null}
        </div>
        {insights.outline.length ? (
          <nav aria-label="Document outline" className="-mx-2 mt-2">
            <ol className="flex flex-col gap-px">
              {insights.outline.map((heading) => {
                const active = heading.index === activeHeading;
                return (
                  <li key={heading.index}>
                    <button
                      type="button"
                      aria-current={active ? "location" : undefined}
                      onClick={() => onHeadingClick(heading.index)}
                      className={cn(
                        "text-caption flex min-h-9 w-full cursor-pointer items-start gap-2.5 rounded-lg py-2 pr-2 text-left",
                        "transition-[background,color] duration-(--duration-fast) motion-reduce:transition-none",
                        heading.level === 1 && "pl-2",
                        heading.level === 2 && "pl-5",
                        heading.level === 3 && "pl-8",
                        active
                          ? "bg-signal/10 text-paper"
                          : "text-mist hover:text-paper hover:bg-white/4",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-[7px] size-1.5 shrink-0 rounded-full",
                          active ? "bg-signal-bright" : LEVELS[heading.level - 1]?.marker,
                        )}
                      />
                      <span className="min-w-0 flex-1 break-words">
                        {heading.text || "Untitled heading"}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-micro text-ash mt-px shrink-0 tabular-nums"
                      >
                        H{heading.level}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : (
          <div className="mt-3 flex items-start gap-3">
            <span
              aria-hidden="true"
              className="text-fog grid size-8 shrink-0 place-items-center rounded-lg bg-white/5"
            >
              <ListTreeIcon className="size-4" />
            </span>
            <p className="text-caption text-fog text-pretty">
              {readOnly ? (
                "This article has no headings yet."
              ) : (
                <>
                  No headings yet. Pick Heading 1–3 from the text style menu, or start a line with{" "}
                  <kbd className="text-bone font-mono">#</kbd> and a space.
                </>
              )}
            </p>
          </div>
        )}
      </section>

      {details.length ? (
        <section aria-labelledby="insights-details" className={card}>
          <h3 id="insights-details" className="text-caption text-bone font-medium">
            Details
          </h3>
          <dl className="mt-2">
            {details.map(({ label, value }) => (
              <div
                key={label}
                className="border-graphite-soft flex min-h-10 items-center justify-between gap-4 border-b py-2 last:border-b-0"
              >
                <dt className="text-caption text-fog shrink-0">{label}</dt>
                <dd className="text-caption text-bone flex min-w-0 items-center justify-end gap-2 text-right">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}

/** The one place Insights carries Signal: the article's length, at a glance. */
function Overview({ insights }: { insights: Insights }) {
  return (
    <section
      aria-labelledby="insights-length"
      className="from-signal/16 via-signal/6 to-signal/2 ring-signal/20 rounded-xl bg-linear-to-br p-4 ring-1 ring-inset"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="insights-length" className="text-caption text-signal-tint font-medium">
            Length
          </h3>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-heading-xl text-paper font-medium tabular-nums">
              {insights.words.toLocaleString()}
            </span>
            <span className="text-caption text-fog">{insights.words === 1 ? "word" : "words"}</span>
          </p>
        </div>
        <p className="text-meta text-bone bg-void/40 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 ring-1 ring-white/8 ring-inset">
          <Clock3Icon aria-hidden="true" className="text-signal-tint size-3.5" />
          {insights.readingMinutes ? `${insights.readingMinutes} min read` : "No reading time"}
        </p>
      </div>
      <dl className="border-signal/14 mt-4 grid grid-cols-3 border-t pt-3">
        {[
          ["Characters", insights.characters],
          ["Paragraphs", insights.paragraphs],
          ["Headings", insights.headings],
        ].map(([label, value], index) => (
          <div key={label} className={cn("min-w-0", index > 0 && "border-signal/14 border-l pl-3")}>
            <dt className="text-meta text-fog truncate">{label}</dt>
            <dd className="text-body text-bone mt-0.5 font-medium tabular-nums">
              {value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
