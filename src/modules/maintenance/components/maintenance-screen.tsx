import { BrandMark } from "@/common-components/brand/brand-mark";

/**
 * Shown in place of every page while maintenance is on. Needs no database or session. Laid out
 * like the account pages: the large centred mark, one heading and a narrow column.
 */
export function MaintenanceScreen() {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16"
    >
      <section aria-labelledby="maintenance-title" className="w-full max-w-sm text-center">
        <BrandMark size="auth" className="mb-5 justify-center" />
        <h1 id="maintenance-title" className="text-heading-xl text-paper font-medium text-balance">
          We’ll be right back
        </h1>
        <p role="status" className="text-body-sm text-fog mt-3 text-pretty">
          LiveDocs is down for a little maintenance. Your articles are safe, exactly as you left
          them.
        </p>
        <span className="text-caption text-mist mt-8 inline-flex items-center gap-2.5 rounded-full bg-white/4 px-4 py-2 ring-1 ring-white/8 ring-inset">
          <span aria-hidden="true" className="bg-signal size-2 rounded-full" />
          Maintenance in progress
        </span>
        <p className="text-caption text-ash mt-6 text-pretty">
          This page refreshes on its own when we’re back.
        </p>
      </section>
    </main>
  );
}
