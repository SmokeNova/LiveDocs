export type LandingStep = {
  title: string;
  body: string;
};

export type SocialNetwork = "github" | "linkedin" | "website" | "email";

export type SocialLink = {
  network: SocialNetwork;
  label: string;
  href: string;
};
