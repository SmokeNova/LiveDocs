import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { articleIdSchema } from "@/modules/articles/schemas";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { ArticleReader } from "@/modules/editor/components/article-reader";
import { BrandMark } from "@/common-components/brand/brand-mark";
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
  return (
    <div className="flex h-dvh flex-col">
      <header className="bg-carbon border-graphite flex h-16 shrink-0 items-center justify-between border-b px-5 sm:px-6">
        <BrandMark withWordmark />
        <Link href="/login" className="text-ui text-fog hover:text-paper rounded-lg px-3 py-2">
          Sign in
        </Link>
      </header>
      <ArticleReader initial={article} publicView />
    </div>
  );
}
