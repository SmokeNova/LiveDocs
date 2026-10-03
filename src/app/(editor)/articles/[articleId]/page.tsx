import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditorPage } from "@/modules/editor/components/editor-page";
import { articleIdSchema } from "@/modules/articles/schemas";
import { requireSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Article" };

export default async function Page({ params }: PageProps<"/articles/[articleId]">) {
  const { articleId } = await params;
  await requireSession(`/articles/${articleId}`);
  if (!articleIdSchema.safeParse(articleId).success) notFound();

  return <EditorPage articleId={articleId} />;
}
