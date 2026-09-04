import { Kbd } from "@/common-components/ui/kbd";

/** The first-run document. The empty state is part of the writing surface. */
function BlankArticle() {
  return (
    <>
      <input
        placeholder="Untitled"
        aria-label="Article title"
        defaultValue=""
        autoComplete="off"
        className="text-title text-paper placeholder:text-ash mb-3 w-full bg-transparent font-medium outline-none"
      />

      <p className="text-meta text-ash mb-6 flex flex-wrap items-center gap-2">
        <span>Sam Reyes</span>
        <span aria-hidden="true">·</span>
        <span>Draft</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tracking-[-0.013em] tabular-nums">0 words</span>
      </p>

      <p className="text-body text-ash">
        Start writing — or press <Kbd>/</Kbd> for commands
      </p>
    </>
  );
}

export { BlankArticle };
