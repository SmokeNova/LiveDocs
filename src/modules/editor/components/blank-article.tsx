function BlankArticleHeader({ title, readOnly }: { title: string; readOnly: boolean }) {
  return (
    <>
      <input
        aria-label="Article title"
        name="article-title"
        placeholder="Untitled"
        defaultValue={title}
        readOnly={readOnly}
        autoComplete="off"
        className="text-title text-paper placeholder:text-ash mb-3 w-full bg-transparent font-medium outline-none read-only:cursor-default focus-visible:shadow-none"
      />

      <p className="text-meta text-ash mb-6 flex flex-wrap items-center gap-2">
        <span>Sam Reyes</span>
        <span aria-hidden="true">·</span>
        <span>Draft</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tracking-[-0.013em] tabular-nums">0 words</span>
        <span aria-hidden="true">·</span>
        <span>Demo · Changes aren’t saved</span>
      </p>
    </>
  );
}

export { BlankArticleHeader };
