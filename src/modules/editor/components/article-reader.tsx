"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor } from "@tiptap/react";
import { ArrowLeftIcon, ChartNoAxesColumnIcon, DownloadIcon, EyeIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { documentExtensions } from "@/modules/editor/utils/editor-extensions";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import { EditorRail } from "@/modules/editor/components/editor-rail";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import type { ArticleDetail } from "@/modules/articles/types";
import type { ArticleAccess } from "@/modules/sharing/types";

export type ReaderArticle = Pick<
  ArticleDetail,
  "id" | "title" | "content" | "ownerName" | "createdAt" | "updatedAt"
> & { canDownload: boolean };
const extensions = documentExtensions(true);
export function ArticleReader({
  initial,
  publicView = false,
  onAccessLost,
}: {
  initial: ReaderArticle;
  publicView?: boolean;
  onAccessLost?: () => void;
}) {
  const [article, setArticle] = useState<ReaderArticle | null>(initial);
  const [railOpen, setRailOpen] = useState(false);
  const [role, setRole] = useState("Viewer");
  const [error, setError] = useState("");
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
  useEffect(() => {
    let gone = false;
    let lost = false;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || lost) return;
      try {
        if (publicView) {
          const next = await articleRequest<ReaderArticle>(`/api/public/articles/${initial.id}`, {
            signal: controller.signal,
          });
          if (!gone) {
            setArticle(next);
            setError("");
          }
        } else {
          const access = await articleRequest<ArticleAccess>(`/api/articles/${initial.id}/access`, {
            signal: controller.signal,
          });
          if (!gone) {
            setArticle((current) =>
              current ? { ...current, canDownload: access.canDownload } : current,
            );
            setRole(access.role);
            setError("");
          }
        }
      } catch (error) {
        if (gone) return;
        if (error instanceof ArticleRequestError && [401, 403, 404].includes(error.status)) {
          lost = true;
          setArticle(null);
          onAccessLost?.();
        } else setError("Could not refresh access. Downloads will recheck your permission.");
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
  }, [initial.id, publicView, onAccessLost]);
  if (!article)
    return (
      <div className="mx-auto max-w-190 px-6 py-16">
        <h1 className="text-heading-xl text-paper">Article unavailable</h1>
        <p role="status" className="text-body text-fog mt-4">
          Your viewing access ended, or the article was removed.
        </p>
        <Link
          href="/articles"
          className="text-ui text-signal-tint mt-6 inline-block underline underline-offset-4"
        >
          Back to articles
        </Link>
      </div>
    );
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="bg-void border-graphite-soft flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b px-5 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {!publicView ? (
            <Button
              variant="subtle"
              size="icon"
              nativeButton={false}
              render={<Link href="/articles" />}
              aria-label="Back to articles"
            >
              <ArrowLeftIcon aria-hidden="true" />
            </Button>
          ) : null}
          <span className="border-graphite text-caption text-fog inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5">
            <EyeIcon aria-hidden="true" className="size-3.5" />
            {publicView ? "View only" : `${role} · View only`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {role === "Editor" && !publicView ? (
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Open editor
            </Button>
          ) : null}
          {article.canDownload ? (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={`${publicView ? "/api/public" : "/api"}/articles/${article.id}/download`}
                />
              }
            >
              <DownloadIcon aria-hidden="true" />
              Download TXT
            </Button>
          ) : null}
          <Button
            variant="subtle"
            aria-label="Article insights"
            aria-expanded={railOpen}
            onClick={() => setRailOpen((v) => !v)}
          >
            <ChartNoAxesColumnIcon aria-hidden="true" />
            <span className="hidden sm:inline">Insights</span>
          </Button>
        </div>
      </div>
      {error ? (
        <p role="status" className="text-caption text-fog px-5 py-2">
          {error}
        </p>
      ) : null}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          id="editor-scroll"
          className="min-h-0 flex-1 overflow-y-auto lg:has-[+aside]:pr-(--rail-width)"
        >
          <article className="mx-auto max-w-190 px-6 pt-10 pb-24 sm:px-10 sm:pt-14">
            <h1 className="text-heading-xl sm:text-title text-paper font-medium break-words">
              {article.title}
            </h1>
            <div className="text-caption text-fog mt-4 mb-10 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{article.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {insights.words} {insights.words === 1 ? "word" : "words"}
              </span>
              <span aria-hidden="true">·</span>
              {/* The reader's own time zone; the server render may differ by a day. */}
              <time dateTime={article.updatedAt} suppressHydrationWarning>
                Updated{" "}
                {new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
                  new Date(article.updatedAt),
                )}
              </time>
            </div>
            <EditorContent
              editor={editor}
              aria-busy={!editor}
              className="prose prose-livedocs max-w-none"
            />
          </article>
        </div>
        <EditorRail
          readOnly
          open={railOpen}
          onOpenChange={setRailOpen}
          insights={insights}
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
