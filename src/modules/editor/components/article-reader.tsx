"use client";
import type * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import Link from "next/link";
import { ChartNoAxesColumnIcon, EyeIcon, Link2OffIcon } from "lucide-react";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { StatusScreen } from "@/common-components/feedback/status-screen";
import { Button } from "@/common-components/ui/button";
import { DocumentPage } from "@/modules/editor/components/document-page";
import { DownloadMenu } from "@/modules/editor/components/download-menu";
import { useDownload } from "@/modules/editor/state/use-download";
import { useActiveHeading } from "@/modules/editor/state/use-active-heading";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { EditorRail } from "@/modules/editor/components/editor-rail";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import type { ArticleDetail } from "@/modules/articles/types";

export type ReaderArticle = Pick<
  ArticleDetail,
  "id" | "title" | "content" | "ownerName" | "createdAt" | "updatedAt"
> & { canDownload: boolean };
const extensions = documentExtensions(true);
/** The anonymous `/view` page: the saved snapshot, refreshed while the page stays open. */
export function ArticleReader({ initial }: { initial: ReaderArticle }) {
  const [article, setArticle] = useState<ReaderArticle | null>(initial);
  const [railOpen, setRailOpen] = useState(false);
  const [error, setError] = useState("");
  const download = useDownload(
    // Follows the refreshed article, so turning downloads on while someone reads works at once.
    article?.canDownload ? `/api/public/articles/${initial.id}/download` : undefined,
    (message) => setError(`Download failed. ${message}`),
  );
  const editor = useEditor({
    extensions,
    content: initial.content,
    editable: false,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: "livedocs-editor", "aria-label": "Article body" } },
  });
  useEffect(() => {
    if (!editor || !article) return;
    editor.commands.setContent(article.content, { emitUpdate: false });
    editor.view.dom
      .querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      .forEach((input) => {
        input.disabled = true;
        input.tabIndex = -1;
      });
  }, [article, editor]);
  const insights = useMemo(
    () => documentInsights(article?.content ?? { type: "doc", content: [] }),
    [article?.content],
  );
  const activeHeading = useActiveHeading(insights.headings, Boolean(editor));
  useEffect(() => {
    let gone = false;
    let lost = false;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || lost) return;
      try {
        const next = await articleRequest<ReaderArticle>(`/api/public/articles/${initial.id}`, {
          signal: controller.signal,
        });
        if (!gone) {
          setArticle(next);
          setError("");
        }
      } catch (error) {
        if (gone) return;
        if (error instanceof ArticleRequestError && [401, 403, 404].includes(error.status)) {
          lost = true;
          setArticle(null);
        } else setError("Could not refresh this article. Downloads will recheck access.");
      }
    }
    const timer = setInterval(() => void refresh(), 30_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      gone = true;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [initial.id]);
  if (!article)
    return (
      <div className="flex h-dvh flex-col">
        <ReaderHeader />
        <StatusScreen
          icon={Link2OffIcon}
          title="Article unavailable"
          description="The owner stopped sharing this link, or the article was removed."
          announce="status"
          actions={
            <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
              Log in to LiveDocs
            </Button>
          }
        />
      </div>
    );
  const updated = new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
    new Date(article.updatedAt),
  );
  return (
    <div className="flex h-dvh flex-col">
      <ReaderHeader>
        <span className="border-graphite text-caption text-fog hidden h-8 items-center gap-1.5 rounded-full border px-2.5 sm:inline-flex">
          <EyeIcon aria-hidden="true" className="size-3.5" />
          View only
        </span>
        {article.canDownload ? (
          <DownloadMenu pending={download.pending} onDownload={download.download} />
        ) : null}
        <Button
          variant="subtle"
          aria-label="Article insights"
          aria-expanded={railOpen}
          aria-controls="editor-insights"
          onClick={() => setRailOpen((v) => !v)}
          className={railOpen ? "text-signal-tint hover:text-signal-tint bg-white/6" : undefined}
        >
          <ChartNoAxesColumnIcon aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Insights</span>
        </Button>
      </ReaderHeader>
      {error ? (
        <p
          role="status"
          className="text-caption text-fog bg-warning/8 border-graphite border-b px-5 py-2.5"
        >
          {error}
        </p>
      ) : null}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          id="editor-scroll"
          className="bg-void flex min-h-0 flex-1 flex-col overflow-y-auto sm:px-6 sm:py-8 lg:has-[+aside]:pr-[calc(var(--rail-width)+24px)]"
        >
          <DocumentPage>
            <h1 className="text-heading-xl sm:text-title text-paper font-medium break-words">
              {article.title}
            </h1>
            <p className="text-caption text-fog mt-4 mb-10 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{article.ownerName}</span>
              <span aria-hidden="true">·</span>
              {/* The reader's own time zone; the server render may differ by a day. */}
              <time dateTime={article.updatedAt} suppressHydrationWarning>
                Updated {updated}
              </time>
            </p>
            <EditorContent
              editor={editor}
              aria-busy={!editor}
              className="prose prose-livedocs max-w-none"
            />
          </DocumentPage>
        </div>
        <EditorRail
          readOnly
          open={railOpen}
          onOpenChange={setRailOpen}
          insights={insights}
          activeHeading={activeHeading}
          details={[
            { label: "Author", value: <span className="truncate">{article.ownerName}</span> },
            {
              label: "Updated",
              value: (
                <time dateTime={article.updatedAt} suppressHydrationWarning>
                  {updated}
                </time>
              ),
            },
          ]}
          onHeadingClick={(index) => {
            editor?.view.dom
              .querySelectorAll<HTMLElement>("h1,h2,h3")
              [index]?.scrollIntoView({ block: "center", behavior: "instant" });
            if (window.matchMedia("(max-width: 1023px)").matches) setRailOpen(false);
          }}
        />
      </div>
    </div>
  );
}

/** The public page's header: the app header's look, without workspace navigation. */
function ReaderHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="bg-carbon bg-header-sheen border-graphite shadow-header z-20 flex h-(--workspace-topbar-height) shrink-0 items-center justify-between gap-3 border-b px-5 sm:px-6">
      <Link href="/" className="rounded-md" aria-label="LiveDocs">
        <BrandMark withWordmark className="max-sm:[&>span]:hidden" />
      </Link>
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {children}
        <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
          Log in
        </Button>
      </div>
    </header>
  );
}
