"use client";
import type { Insights } from "@/modules/editor/types";
import { cn } from "@/lib/utils";

export function InsightsPanel({
  insights,
  onHeadingClick,
}: {
  insights: Insights;
  onHeadingClick: (index: number) => void;
}) {
  const stats = [
    ["Words", insights.words],
    ["Characters", insights.characters],
    ["Paragraphs", insights.paragraphs],
    ["Headings", insights.headings],
    ["Links", insights.links],
    ["Code blocks", insights.codeBlocks],
    ["Images", insights.images],
  ];
  return (
    <div className="p-6">
      <p className="text-ui text-fog">A live view of your document’s structure.</p>
      <dl className="border-graphite-soft mt-6 border-b pb-6">
        <div className="mb-5 flex items-center justify-between">
          <dt className="text-ui text-mist">Reading time</dt>
          <dd className="text-ui text-bone font-medium tabular-nums">
            {insights.readingMinutes ? `${insights.readingMinutes} min` : "—"}
          </dd>
        </div>
        {stats.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between py-2">
            <dt className="text-caption text-fog">{label}</dt>
            <dd className="text-ui text-bone tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section className="mt-6">
        <h3 className="text-body-sm text-bone font-medium">Outline</h3>
        <p className="text-caption text-ash mt-1">Navigate by heading.</p>
        {insights.outline.length ? (
          <nav aria-label="Document outline" className="mt-4 flex flex-col gap-1">
            {insights.outline.map((heading) => (
              <button
                key={heading.index}
                type="button"
                onClick={() => onHeadingClick(heading.index)}
                className={cn(
                  "text-caption text-fog hover:text-paper flex min-h-10 cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-(--duration-fast) hover:bg-white/4 motion-reduce:transition-none",
                  heading.level === 2 && "ml-3",
                  heading.level === 3 && "ml-6",
                )}
              >
                <span className="text-meta text-ash shrink-0 tabular-nums">H{heading.level}</span>
                <span className="min-w-0 break-words">{heading.text || "Untitled heading"}</span>
              </button>
            ))}
          </nav>
        ) : (
          <p className="text-ui text-fog mt-4">
            Add headings to organize your article. They’ll appear here as you write.
          </p>
        )}
      </section>
    </div>
  );
}
