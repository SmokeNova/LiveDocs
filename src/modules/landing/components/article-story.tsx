"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/common-components/ui/button";
import { ArticleSheet } from "@/modules/landing/components/article-sheet";
import { STORY_STEPS } from "@/modules/landing/constants";
import type { SheetState } from "@/modules/landing/types";
import { cn } from "@/lib/utils";

const COLUMNS =
  "mx-auto grid w-full max-w-(--page-max-width) gap-x-14 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] xl:gap-x-20";

const numeral = (index: number) => String(index + 1).padStart(2, "0");

/** Which step sits in the middle band of the viewport; the sticky sheet follows it. */
function useActiveStep(root: React.RefObject<HTMLElement | null>) {
  const [active, setActive] = React.useState<SheetState>(STORY_STEPS[0].id);
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(entry.target.id as SheetState);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    root.current?.querySelectorAll("[data-step]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [root]);
  return active;
}

/**
 * The hero, then the five steps of one article's life. On wide screens one sheet stays beside the
 * steps and only ever gains what each step adds; on narrow screens each step carries its own copy.
 */
export function ArticleStory() {
  const root = React.useRef<HTMLDivElement>(null);
  const active = useActiveStep(root);
  const activeIndex = STORY_STEPS.findIndex((step) => step.id === active);

  return (
    <div ref={root}>
      <section aria-labelledby="landing-title" className={cn(COLUMNS, "items-center")}>
        <div className="flex flex-col justify-center pt-12 pb-14 sm:pt-16 lg:min-h-[calc(100dvh-4rem)] lg:py-16">
          <h1
            id="landing-title"
            className="text-title sm:text-section xl:text-hero text-paper font-medium text-balance"
          >
            Write together, <span className="sm:inline-block">on the same page.</span>
          </h1>
          <p className="text-body-lg text-mist mt-6 max-w-md text-pretty">
            LiveDocs is an editor for articles you write with other people. Everyone types in the
            same document at once, each cursor carries a name, and you decide who can edit, who can
            read, and when it goes public.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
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
          <nav aria-label="How an article comes together" className="mt-16 hidden lg:block">
            <ol className="grid gap-0.5">
              {STORY_STEPS.map((step, index) => {
                const current = index === Math.max(activeIndex, 0);
                return (
                  <li key={step.id}>
                    <a
                      href={`#${step.id}`}
                      aria-current={current ? "step" : undefined}
                      className={cn(
                        "text-caption group flex items-center gap-3 rounded-md py-1 transition-colors duration-(--duration-fast)",
                        current ? "text-bone" : "text-fog hover:text-bone",
                      )}
                    >
                      <span
                        className={cn(
                          "text-meta font-mono tabular-nums",
                          current ? "text-signal-tint" : "text-ash group-hover:text-mist",
                        )}
                      >
                        {numeral(index)}
                      </span>
                      {step.title}
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
        <ArticleSheet state="together" animate className="pb-20 lg:pb-0" />
      </section>

      <section aria-labelledby="story-title" className={COLUMNS}>
        <h2 id="story-title" className="sr-only">
          How an article comes together
        </h2>
        <ol className="lg:pt-[16vh] lg:pb-[18vh]">
          {STORY_STEPS.map((step, index) => {
            const current = index === activeIndex;
            return (
              <li
                key={step.id}
                id={step.id}
                data-step
                className="scroll-mt-24 border-t border-white/6 py-14 lg:flex lg:min-h-[64vh] lg:flex-col lg:justify-center lg:border-t-0 lg:py-0"
              >
                <h3
                  className={cn(
                    "text-heading-xl flex items-baseline gap-4 font-medium text-balance",
                    "transition-colors duration-(--duration-slow) ease-(--ease-out) motion-reduce:transition-none",
                    current ? "text-paper" : "text-paper lg:text-fog",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "text-caption font-mono tabular-nums",
                      current ? "text-signal-tint" : "text-ash",
                    )}
                  >
                    {numeral(index)}
                  </span>
                  {step.title}
                </h3>
                <p
                  className={cn(
                    "text-body-lg mt-4 max-w-md text-pretty transition-colors duration-(--duration-slow) motion-reduce:transition-none",
                    current ? "text-mist" : "text-mist lg:text-fog",
                  )}
                >
                  {step.body}
                </p>
                {/* The hero already shows this moment on phones. */}
                {step.id === "together" ? null : (
                  <ArticleSheet state={step.id} compact className="mt-10 lg:hidden" />
                )}
              </li>
            );
          })}
        </ol>
        {/* Starts level with step 01, so it never sits right under the hero's sheet. */}
        <div className="hidden lg:block lg:pt-[max(0rem,calc(48vh-16.5rem))]">
          <div className="sticky top-[max(5rem,calc(50dvh-17rem))]">
            <ArticleSheet state={active} animate />
          </div>
        </div>
      </section>
    </div>
  );
}
