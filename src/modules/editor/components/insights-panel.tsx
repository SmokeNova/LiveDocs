"use client";
import type { Insights } from "@/modules/editor/types";
import { Clock3Icon, ListTreeIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function InsightsPanel({
  insights,
  onHeadingClick,
  readOnly = false,
}: {
  insights: Insights;
  onHeadingClick: (index: number) => void;
  readOnly?: boolean;
}) {
  const levels = [1, 2, 3].map((level) => ({
    level,
    count: insights.outline.filter((heading) => heading.level === level).length,
  }));
  return (
    <div className="space-y-6 p-5 sm:p-6">
      <p className="text-caption text-fog">
        {readOnly
          ? "The article, at a glance. Explore its structure below."
          : "Your writing, at a glance. Updates as you type."}
      </p>
      <section
        aria-label="Writing metrics"
        className="bg-obsidian border-graphite-soft overflow-hidden rounded-xl border"
      >
        <dl className="grid grid-cols-2">
          {[
            ["Words", insights.words],
            ["Characters", insights.characters],
            ["Paragraphs", insights.paragraphs],
            ["Headings", insights.headings],
          ].map(([label, value], index) => (
            <div
              key={label}
              className={cn(
                "px-4 py-4",
                index % 2 === 0 && "border-graphite-soft border-r",
                index < 2 && "border-graphite-soft border-b",
              )}
            >
              <dt className="text-caption text-fog">{label}</dt>
              <dd className="text-subheading text-bone mt-1 font-medium tabular-nums">
                {value.toLocaleString()}
              </dd>
            </div>
          ))}
        </dl>
        <div className="border-graphite-soft text-caption text-fog flex items-center gap-2 border-t px-4 py-3">
          <Clock3Icon aria-hidden="true" className="text-signal-tint size-3.5" />
          <span>Reading time</span>
          <span className="text-bone ml-auto font-medium tabular-nums">
            {insights.readingMinutes ? `${insights.readingMinutes} min` : "—"}
          </span>
        </div>
      </section>
      <section aria-labelledby="document-structure-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 id="document-structure-heading" className="text-ui text-bone font-medium">
            Document structure
          </h3>
          <ListTreeIcon aria-hidden="true" className="text-ash size-4" />
        </div>
        <div className="bg-obsidian border-graphite-soft overflow-hidden rounded-xl border">
          <dl className="grid grid-cols-3">
            {levels.map(({ level, count }) => (
              <div
                key={level}
                className="border-graphite-soft border-r px-3 py-4 text-center last:border-r-0"
              >
                <dt className="text-meta text-fog">H{level}</dt>
                <dd
                  className={cn(
                    "text-lead mt-1 font-medium tabular-nums",
                    count ? "text-signal-tint" : "text-ash",
                  )}
                >
                  {count}
                </dd>
              </div>
            ))}
          </dl>
          <dl className="border-graphite-soft flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            {[
              ["Links", insights.links],
              ["Code blocks", insights.codeBlocks],
              ["Images", insights.images],
            ].map(([label, count]) => (
              <div key={label} className="text-meta flex items-center gap-1.5">
                <dt className="text-fog">{label}</dt>
                <dd className="text-bone tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section>
        <h3 className="text-ui text-bone font-medium">Outline</h3>
        <p className="text-caption text-fog mt-1">Select a heading to jump to it.</p>
        {insights.outline.length ? (
          <nav aria-label="Document outline" className="border-graphite-soft mt-3 border-t pt-3">
            {insights.outline.map((heading) => (
              <button
                key={heading.index}
                type="button"
                onClick={() => onHeadingClick(heading.index)}
                className={cn(
                  "text-caption text-mist hover:text-paper flex min-h-11 w-full cursor-pointer items-start gap-3 rounded-lg px-2 py-2.5 text-left transition-colors duration-(--duration-fast) hover:bg-white/4 motion-reduce:transition-none",
                  heading.level === 2 && "pl-4",
                  heading.level === 3 && "pl-6",
                )}
              >
                <span className="bg-obsidian text-meta text-fog grid h-6 w-7 shrink-0 place-items-center rounded font-medium tabular-nums">
                  H{heading.level}
                </span>
                <span className="min-w-0 pt-0.5 break-words">
                  {heading.text || "Untitled heading"}
                </span>
              </button>
            ))}
          </nav>
        ) : (
          <p className="bg-obsidian border-graphite-soft text-caption text-fog mt-3 rounded-xl border p-4 leading-relaxed">
            Add headings to organize your article. They’ll appear here as you write.
          </p>
        )}
      </section>
    </div>
  );
}
