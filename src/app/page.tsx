import type { Metadata } from "next";

import { LandingPage } from "@/modules/landing/components/landing-page";

export const metadata: Metadata = {
  title: { absolute: "LiveDocs · Write together, on the same page" },
  description:
    "A shared editor for articles and long-form writing. Start a draft, invite the people you work with, and write together in real time.",
};

// Signed-in visitors are sent to /articles by the proxy, so this page never needs a session.
export default function RootPage() {
  return <LandingPage />;
}
