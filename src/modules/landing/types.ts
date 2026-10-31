export type LandingStep = {
  title: string;
  body: string;
};

export type SocialNetwork = "github" | "linkedin" | "portfolio";

export type SocialLink = {
  network: SocialNetwork;
  label: string;
  href: string;
};
