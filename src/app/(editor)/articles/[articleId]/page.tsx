import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditorPage } from "@/modules/editor/components/editor-page";
import { WorkspaceChrome } from "@/modules/shell/components/workspace-chrome";
import { articleIdSchema } from "@/modules/articles/schemas";
import { getAccount } from "@/modules/account/data/account";
import { requireSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Article" };

export default async function Page({ params }: PageProps<"/articles/[articleId]">) {
  const { articleId } = await params;
  await requireSession(`/articles/${articleId}`);
  const account = await getAccount();
  if (!articleIdSchema.safeParse(articleId).success) notFound();

  return (
    <WorkspaceChrome account={account}>
      <EditorPage articleId={articleId} />
    </WorkspaceChrome>
  );
}
