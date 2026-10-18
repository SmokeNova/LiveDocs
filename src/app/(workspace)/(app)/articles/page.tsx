import type { Metadata } from "next";

import { ArticlesPage } from "@/modules/articles/components/articles-page";
import { requireSession } from "@/server/auth/session";
import { articlesFor } from "@/modules/articles/data/articles-server";
import { articleListSchema } from "@/modules/articles/schemas";

export const metadata: Metadata = {
  title: "Articles",
};

export default async function Page({ searchParams }: PageProps<"/articles">) {
  const session = await requireSession("/articles");
  const parsed = articleListSchema.safeParse(await searchParams);
  const options = parsed.success ? parsed.data : articleListSchema.parse({});
  const initial = await articlesFor(session.user.id).list(options);
  return <ArticlesPage initial={initial} initialOptions={options} />;
}
