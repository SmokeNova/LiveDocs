import type { Metadata } from "next";

import { ArticlesPage } from "@/modules/articles/components/articles-page";
import { requireSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Articles",
};

export default async function Page() {
  await requireSession("/articles");
  return <ArticlesPage />;
}
