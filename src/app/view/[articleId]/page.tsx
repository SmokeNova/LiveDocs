import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articleIdSchema } from "@/modules/articles/schemas";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { ArticleReader } from "@/modules/editor/components/article-reader";
import { getDb } from "@/server/db/client";
import { AppError } from "@/server/errors";
export const metadata: Metadata = {
  title: "Shared article",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function Page({ params }: PageProps<"/view/[articleId]">) {
  const { articleId } = await params;
  if (!articleIdSchema.safeParse(articleId).success) notFound();
  let article;
  try {
    article = await articleReaderService(getDb(), null, true).read(articleId);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
  return <ArticleReader initial={article} />;
}
