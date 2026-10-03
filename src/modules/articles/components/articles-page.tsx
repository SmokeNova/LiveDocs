"use client";

import * as React from "react";
import { PlusIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import { ShareArticleDialog } from "@/modules/editor/components/share-article-dialog";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

import { ARTICLES } from "../data/articles";
import { ArticlesFilters } from "./articles-filters";
import { ArticlesTable } from "./articles-table";
import { queryArticles } from "../utils/query-articles";
import type { ArticleListItem, ArticleScope, ArticleSort } from "../types";

/**
 * The articles list. Filtering is local and synchronous against fixtures for
 * the design pass; the seams (`queryArticles`, the fixture module) are shaped
 * so the functional build can swap in TanStack Query without touching the
 * presentation.
 */
function ArticlesPage() {
  const { notify } = useWorkspaceChrome();

  const [articles, setArticles] = React.useState<ArticleListItem[]>(ARTICLES);
  const [scope, setScope] = React.useState<ArticleScope>("all");
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<ArticleSort>("updated");
  const [shareTarget, setShareTarget] = React.useState<ArticleListItem | null>(null);

  const rows = React.useMemo(
    () => queryArticles(articles, { scope, search, sort }),
    [articles, scope, search, sort],
  );

  const liveCount = React.useMemo(
    () => articles.reduce((total, article) => total + (article.livePresence ? 1 : 0), 0),
    [articles],
  );

  const handleDelete = React.useCallback(
    (article: ArticleListItem) => {
      setArticles((current) => current.filter((item) => item.id !== article.id));
      notify("Article deleted", "danger");
    },
    [notify],
  );

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-paper font-medium">Articles</h1>
          <p className="text-ui text-fog mt-2">
            {articles.length} articles ·{" "}
            {liveCount > 0
              ? `${liveCount} with people editing right now`
              : "nobody editing right now"}
          </p>
        </div>

        <Button variant="primary" size="lg" onClick={() => notify("Draft created")}>
          <PlusIcon aria-hidden="true" />
          New Article
        </Button>
      </div>

      <ArticlesFilters
        scope={scope}
        onScopeChange={setScope}
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={setSort}
      />

      <ArticlesTable
        articles={rows}
        totalCount={articles.length}
        sort={sort}
        onSortChange={setSort}
        onShare={setShareTarget}
        onDelete={handleDelete}
      />

      <ShareArticleDialog
        articleTitle={shareTarget?.title ?? ""}
        open={shareTarget !== null}
        onOpenChange={(open) => {
          if (!open) setShareTarget(null);
        }}
      />
    </>
  );
}

export { ArticlesPage };
