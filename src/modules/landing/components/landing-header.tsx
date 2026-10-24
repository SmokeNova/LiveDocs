"use client";

import Link from "next/link";
import * as React from "react";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { TopNavLink } from "@/common-components/navigation/top-nav-link";
import { Button } from "@/common-components/ui/button";
import { STEPS_SECTION_ID } from "@/modules/landing/constants";

/** Whether the section with `id` crosses the middle of the viewport. */
function useSectionInView(id: string) {
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const section = document.getElementById(id);
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "-45% 0px -50% 0px",
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [id]);
  return inView;
}

/**
 * The visitor's header. Same height, gutters, surface and nav items as the signed-in app header,
 * so the product feels like one place before and after sign-in.
 */
export function LandingHeader() {
  const onSteps = useSectionInView(STEPS_SECTION_ID);

  return (
    <header className="bg-carbon bg-header-sheen border-graphite shadow-header sticky top-0 z-20 border-b">
      <div className="flex h-(--workspace-topbar-height) w-full items-center justify-between gap-2 px-5 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-5">
          <Link href="/" aria-label="LiveDocs home" className="rounded-md">
            <BrandMark withWordmark className="max-sm:[&>span]:hidden" />
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-1 sm:flex">
            <TopNavLink
              href={`#${STEPS_SECTION_ID}`}
              active={onSteps}
              aria-current={onSteps ? "location" : undefined}
            >
              How it works
            </TopNavLink>
          </nav>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <TopNavLink href="/login">Log in</TopNavLink>
          <Button variant="outline" nativeButton={false} render={<Link href="/signup" />}>
            Create account
          </Button>
        </div>
      </div>
      {/* A thread of Signal light along the bottom edge. */}
      <span aria-hidden="true" className="bg-signal-rule absolute inset-x-0 -bottom-px h-px" />
    </header>
  );
}
