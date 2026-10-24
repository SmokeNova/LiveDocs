"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { LANDING_STEPS, STEPS_SECTION_ID } from "@/modules/landing/constants";

/** Delay between one step lighting up and the next. */
const STEP_DELAY_MS = 260;

/**
 * Four steps on one rail: a vertical timeline on phones and tablets, a single row on desktop.
 * The first time the rail scrolls into view, Signal light runs along it from step to step. The
 * steps are readable before and without that; under reduced motion they light up at once.
 */
export function LandingSteps() {
  const railRef = React.useRef<HTMLOListElement>(null);
  const [lit, setLit] = React.useState(false);

  React.useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setLit(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={STEPS_SECTION_ID}
      aria-labelledby="steps-title"
      className="border-graphite scroll-mt-16 border-t"
    >
      <div className="mx-auto w-full max-w-(--page-max-width) px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
        <div className="max-w-xl">
          <h2 id="steps-title" className="text-heading-xl text-paper font-strong text-balance">
            How it works
          </h2>
          <p className="text-body sm:text-body-lg text-fog mt-3 text-pretty">
            From a blank page to writing together, in four steps.
          </p>
        </div>

        <ol
          ref={railRef}
          data-lit={lit || undefined}
          className="group/rail mt-12 grid lg:mt-14 lg:grid-cols-4"
        >
          {LANDING_STEPS.map((step, index) => {
            const last = index === LANDING_STEPS.length - 1;
            return (
              <li
                key={step.title}
                style={{ "--step-delay": `${index * STEP_DELAY_MS}ms` } as React.CSSProperties}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 lg:grid-cols-1 lg:content-start lg:gap-y-5"
              >
                <div className="flex flex-col items-center lg:flex-row">
                  <span
                    className={cn(
                      "text-meta grid size-9 shrink-0 place-items-center rounded-full font-mono ring-1 ring-inset",
                      "bg-carbon text-fog ring-graphite",
                      "transition-[background-color,color,box-shadow] delay-(--step-delay) duration-(--duration-slow) ease-(--ease-out)",
                      "group-data-lit/rail:bg-signal/12 group-data-lit/rail:text-signal-tint group-data-lit/rail:ring-signal/40",
                      "motion-reduce:transition-none",
                    )}
                  >
                    {index + 1}
                  </span>
                  {/* The rail to the next step; the last step ends the line. */}
                  {last ? null : (
                    <span
                      aria-hidden="true"
                      className="bg-graphite relative my-2 w-0.5 flex-1 overflow-hidden rounded-full lg:mx-3 lg:my-0 lg:h-0.5 lg:w-auto"
                    >
                      <span
                        className={cn(
                          "from-signal to-signal/60 absolute inset-0 bg-linear-to-b lg:bg-linear-to-r",
                          "origin-top scale-y-0 lg:origin-left lg:scale-x-0 lg:scale-y-100",
                          "transition-transform delay-(--step-delay) duration-700 ease-(--ease-out)",
                          "group-data-lit/rail:scale-y-100 lg:group-data-lit/rail:scale-x-100",
                          "motion-reduce:transition-none",
                        )}
                      />
                    </span>
                  )}
                </div>
                <div className={cn("pt-1.5 lg:pt-0 lg:pr-6", !last && "max-lg:pb-8")}>
                  <h3 className="text-body text-paper font-medium">{step.title}</h3>
                  <p className="text-body-sm text-fog mt-1.5 max-w-xl text-pretty">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
