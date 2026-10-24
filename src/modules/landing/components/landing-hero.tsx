import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/common-components/ui/button";

/**
 * Text on the left and the editor on the right; below `lg` the screenshot drops under the text.
 * The screenshot is the real app with a real article (provenance in `public/landing/README.md`).
 */
export function LandingHero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-x-clip">
      <div aria-hidden="true" className="bg-landing-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid w-full max-w-(--page-max-width) items-center gap-12 px-5 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12 lg:pt-24 lg:pb-24 xl:gap-16">
        <div className="flex max-w-xl flex-col items-start">
          <h1
            id="hero-title"
            className="text-title sm:text-section text-paper font-strong text-balance"
          >
            Write together, <span className="block">on the same page.</span>
          </h1>
          <p className="text-body-lg sm:text-lead text-mist mt-5 max-w-lg text-pretty sm:mt-6">
            LiveDocs is a shared editor for articles and long-form writing. Start a draft, invite
            the people you work with, and shape it together in real time.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-10">
            <Button
              variant="primary"
              size="lg"
              nativeButton={false}
              render={<Link href="/signup" />}
            >
              Create account
              <ArrowRightIcon aria-hidden="true" />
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

        <figure className="relative 2xl:-mr-32">
          <div
            aria-hidden="true"
            className="bg-landing-halo pointer-events-none absolute -inset-x-10 -inset-y-14 sm:-inset-x-16"
          />
          <Image
            src="/landing/editor-showcase.png"
            alt="The LiveDocs editor: an article titled “Release notes people actually read”, with a collaborator’s named selection in the text and the Insights panel showing word count, structure and outline."
            width={2200}
            height={1240}
            sizes="(min-width: 1536px) 860px, (min-width: 1024px) 60vw, 100vw"
            preload
            className="ring-graphite-strong shadow-panel relative w-full rounded-xl ring-1"
          />
        </figure>
      </div>
    </section>
  );
}
