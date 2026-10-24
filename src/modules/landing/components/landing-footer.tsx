import Link from "next/link";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { TopNavLink } from "@/common-components/navigation/top-nav-link";
import { buttonVariants } from "@/common-components/ui/button";
import { SocialIcon } from "@/modules/landing/components/social-icon";
import { SOCIAL_LINKS, STEPS_SECTION_ID } from "@/modules/landing/constants";

export function LandingFooter() {
  return (
    <footer className="bg-carbon border-graphite relative border-t">
      <span aria-hidden="true" className="bg-signal-rule absolute inset-x-0 -top-px h-px" />
      <div className="mx-auto grid w-full max-w-(--page-max-width) gap-8 px-5 py-12 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div>
          <Link href="/" aria-label="LiveDocs home" className="inline-flex rounded-md">
            <BrandMark withWordmark />
          </Link>
          <p className="text-body-sm text-fog mt-3 max-w-sm text-pretty">
            Write it together. Share it when it’s ready.
          </p>
        </div>
        <nav aria-label="Footer" className="-mx-3 flex flex-wrap items-center gap-1">
          <TopNavLink href={`#${STEPS_SECTION_ID}`}>How it works</TopNavLink>
          <TopNavLink href="/login">Log in</TopNavLink>
          <TopNavLink href="/signup">Create account</TopNavLink>
        </nav>
      </div>

      <div className="border-t border-white/6">
        <div className="mx-auto flex w-full max-w-(--page-max-width) flex-col-reverse gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-caption text-ash">LiveDocs is a portfolio showcase project.</p>
          <ul aria-label="Elsewhere" className="-mx-2 flex items-center gap-1">
            {SOCIAL_LINKS.map((link) => {
              const external = link.href.startsWith("http");
              return (
                <li key={link.network}>
                  <a
                    href={link.href}
                    aria-label={external ? `${link.label} (opens in a new tab)` : link.label}
                    title={link.label}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={buttonVariants({ variant: "subtle", size: "icon" })}
                  >
                    <SocialIcon network={link.network} className="size-4" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </footer>
  );
}
