import { buttonVariants } from "@/common-components/ui/button";
import { SocialIcon } from "@/modules/landing/components/social-icon";
import { SOCIAL_LINKS } from "@/modules/landing/constants";

export function LandingFooter() {
  return (
    <footer className="bg-carbon border-graphite relative border-t">
      <span aria-hidden="true" className="bg-signal-rule absolute inset-x-0 -top-px h-px" />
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
    </footer>
  );
}
