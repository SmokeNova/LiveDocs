import { SkipLink } from "@/common-components/a11y/skip-link";
import { LandingFooter } from "@/modules/landing/components/landing-footer";
import { LandingHeader } from "@/modules/landing/components/landing-header";
import { LandingHero } from "@/modules/landing/components/landing-hero";
import { LandingSteps } from "@/modules/landing/components/landing-steps";

/** The page signed-out visitors see at `/`. */
export function LandingPage() {
  return (
    <>
      <SkipLink />
      <LandingHeader />
      <main id="main-content" className="flex-1">
        <LandingHero />
        <LandingSteps />
      </main>
      <LandingFooter />
    </>
  );
}
