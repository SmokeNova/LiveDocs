import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditorPage } from "@/modules/editor/components/editor-page";
import { EditorRoomProvider } from "@/modules/editor/state/editor-room";
import { WorkspaceChrome } from "@/modules/shell/components/workspace-chrome";
import { FEATURED_ARTICLE_ID, findArticle } from "@/modules/articles/data/articles";
import { getAccount } from "@/modules/account/data/account";
import { requireSession } from "@/server/auth/session";

export async function generateMetadata({
  params,
}: PageProps<"/articles/[articleId]">): Promise<Metadata> {
  const { articleId } = await params;
  return { title: findArticle(articleId)?.title ?? "Article" };
}

export default async function Page({ params }: PageProps<"/articles/[articleId]">) {
  const { articleId } = await params;
  await requireSession(`/articles/${articleId}`);
  const account = await getAccount();
  const article = findArticle(articleId);

  if (!article) notFound();

  /**
   * Only the demo article carries prose, threads and presence. Everything else
   * opens as a blank document, which is also how a freshly created article
   * will behave once creation is wired up.
   */
  const hasContent = article.id === FEATURED_ARTICLE_ID;
  const readOnly = article.role === "Viewer";

  return (
    <WorkspaceChrome account={account}>
      <EditorRoomProvider initialRailOpen={hasContent} seedThreads={hasContent ? undefined : []}>
        <EditorPage
          articleId={article.id}
          title={article.title}
          hasContent={hasContent}
          readOnly={readOnly}
        />
      </EditorRoomProvider>
    </WorkspaceChrome>
  );
}
