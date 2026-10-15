import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { articleIdSchema } from "@/modules/articles/schemas";
import { articleReaderService } from "@/modules/articles/data/article-reader-service";
import { ArticleReader } from "@/modules/editor/components/article-reader";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { Button } from "@/common-components/ui/button";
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
      <header className="bg-carbon bg-header-sheen border-graphite shadow-header flex h-(--workspace-topbar-height) shrink-0 items-center justify-between gap-4 border-b px-5 sm:px-6">
        <Link href="/" className="rounded-md" aria-label="LiveDocs">
          <BrandMark withWordmark />
        </Link>
        <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
          Log in
        </Button>
      </header>
      <ArticleReader initial={article} publicView />
    </div>
  );
}
