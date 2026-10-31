import type * as React from "react";

import { BrandMark } from "@/common-components/brand/brand-mark";

type BrandedStatusPageProps = {
  title: string;
  description: React.ReactNode;
  /** `alert` for failures the visitor did not cause, else `status`. */
  announce?: "alert" | "status";
  /** A primary action first, then at most one secondary. */
  actions?: React.ReactNode;
  footnote?: React.ReactNode;
};

/**
 * A whole page that stands in for one that can't be shown: not found, failed, an unavailable
 * public link. Laid out like the account and maintenance pages, with the large centred mark,
 * because there is no app chrome around it to say where the visitor is.
 */
function BrandedStatusPage({
  title,
  description,
  announce,
  actions,
  footnote,
}: BrandedStatusPageProps) {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16"
    >
      <section aria-labelledby="status-title" className="w-full max-w-sm text-center">
        <BrandMark size="auth" className="mb-5 justify-center" />
        <h1 id="status-title" className="text-heading-xl text-paper font-medium text-balance">
          {title}
        </h1>
        <p role={announce} className="text-body-sm text-fog mt-3 text-pretty">
          {description}
        </p>
        {actions ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>
        ) : null}
        {footnote ? <p className="text-caption text-ash mt-6 text-pretty">{footnote}</p> : null}
      </section>
    </main>
  );
}

export { BrandedStatusPage };
