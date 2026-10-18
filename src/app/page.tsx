import type { Metadata } from "next";

import { LandingPage } from "@/modules/landing/components/landing-page";

export const metadata: Metadata = {
  title: { absolute: "LiveDocs · Write together, on the same page" },
  description:
    "An editor for articles you write with other people: everyone types at once with named cursors, and you decide who can edit, who can read and when it goes public.",
};

// Signed-in visitors are sent to /articles by the proxy, so this page never needs a session.
export default function RootPage() {
  return <LandingPage />;
}
