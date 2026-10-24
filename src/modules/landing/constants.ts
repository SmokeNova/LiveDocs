import type { LandingStep, SocialLink } from "@/modules/landing/types";

/** The in-page anchor the header's "How it works" link scrolls to. */
export const STEPS_SECTION_ID = "how-it-works";

export const LANDING_STEPS: LandingStep[] = [
  {
    title: "Create an account",
    body: "Sign up with your email and confirm it with a one-time code.",
  },
  {
    title: "Start an article",
    body: "Open a blank page and write. Headings, lists, tables and images are a click away.",
  },
  {
    title: "Invite collaborators",
    body: "Share it by email as an editor or a viewer, or turn on a public link for readers.",
  },
  {
    title: "Write together",
    body: "Work in the same article at the same time and see every change as it happens.",
  },
];

/** Placeholders until the real profiles are set; swap the hrefs here and nowhere else. */
export const SOCIAL_LINKS: SocialLink[] = [
  { network: "github", label: "GitHub", href: "https://github.com/" },
  { network: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/" },
  { network: "website", label: "Portfolio", href: "https://example.com/" },
  { network: "email", label: "Email", href: "mailto:hello@example.com" },
];
