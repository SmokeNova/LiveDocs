import type { Metadata } from "next";

import { ArticlesPage } from "@/modules/articles/components/articles-page";

export const metadata: Metadata = {
  title: "Articles",
};

export default function Page() {
  return <ArticlesPage />;
}
