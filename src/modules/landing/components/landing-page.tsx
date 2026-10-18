import Link from "next/link";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { Button } from "@/common-components/ui/button";
import { ArticleStory } from "@/modules/landing/components/article-story";
import { DETAILS } from "@/modules/landing/constants";

/** The page signed-out visitors see at `/`. */
export function LandingPage() {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-(--page-max-width) items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="LiveDocs home" className="rounded-md">
          <BrandMark withWordmark />
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Button variant="subtle" nativeButton={false} render={<Link href="/login" />}>
            Log in
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/signup" />}>
            Create account
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        <ArticleStory />

        <section
          aria-labelledby="details-title"
          className="bg-carbon border-y border-white/6 py-20 sm:py-24"
        >
          <div className="mx-auto grid w-full max-w-(--page-max-width) gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16 xl:gap-24">
            <div>
              <h2
                id="details-title"
                className="text-heading-xl text-paper max-w-[16ch] font-medium text-balance"
              >
                The rest stays out of your way.
              </h2>
              <p className="text-body text-mist mt-4 max-w-sm text-pretty">
                A calm editor with the few extras long-form writing actually needs.
              </p>
            </div>
            <dl className="grid gap-x-12 sm:grid-cols-2">
              {DETAILS.map((detail) => (
                <div key={detail.title} className="border-t border-white/8 py-6">
                  <dt className="text-body-sm text-bone font-medium">{detail.title}</dt>
                  <dd className="text-body-sm text-fog mt-2 text-pretty">{detail.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section aria-labelledby="close-title" className="py-24 sm:py-32">
          <div className="mx-auto flex w-full max-w-(--page-max-width) flex-col items-start gap-9 px-5 sm:px-8">
            <div>
              <h2
                id="close-title"
                className="text-title sm:text-section text-paper max-w-[14ch] font-medium text-balance"
              >
                Start an article with someone.
              </h2>
              <p className="text-body-lg text-mist mt-5 max-w-md text-pretty">
                Create an account in a minute. We’ll email you a code to confirm it’s you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                size="lg"
                nativeButton={false}
                render={<Link href="/signup" />}
              >
                Create account
              </Button>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Log in
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/6">
        <div className="text-caption text-ash mx-auto flex w-full max-w-(--page-max-width) flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8">
          <BrandMark withWordmark size="sm" />
          <nav aria-label="Footer" className="flex gap-6">
            <Link
              href="/login"
              className="hover:text-bone transition-colors duration-(--duration-fast)"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="hover:text-bone transition-colors duration-(--duration-fast)"
            >
              Create account
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
