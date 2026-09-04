import { CheckIcon } from "lucide-react";

function SampleArticleHeader({ title }: { title: string }) {
  return (
    <>
      <h1 className="text-title text-paper mb-3 font-medium text-balance">{title}</h1>
      <p className="text-meta text-ash mb-6 flex flex-wrap items-center gap-2">
        <span>Sam Reyes</span>
        <span aria-hidden="true">·</span>
        <span>Edited just now</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tracking-[-0.013em] tabular-nums">742 words</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1">
          <CheckIcon aria-hidden="true" className="text-success size-2.5" strokeWidth={2.5} />
          Saved
        </span>
      </p>
    </>
  );
}

export { SampleArticleHeader };
