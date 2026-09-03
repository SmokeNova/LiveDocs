import type { ArticleListItem, ArticleScope, ArticleSort } from "../types";

type QueryOptions = {
  scope: ArticleScope;
  search: string;
  sort: ArticleSort;
};

const SCOPE_PREDICATE: Record<ArticleScope, (article: ArticleListItem) => boolean> = {
  all: () => true,
  mine: (article) => article.mine,
  shared: (article) => !article.mine,
};

const SORT_COMPARATOR: Record<ArticleSort, (a: ArticleListItem, b: ArticleListItem) => number> = {
  updated: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  created: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  title: (a, b) => a.title.localeCompare(b.title),
};

/**
 * Scope, search and sort in a single pass over the list, then one sort. Pure
 * and synchronous — this is the shape the TanStack Query selector will take
 * once the list is served from Postgres.
 */
export function queryArticles(
  articles: ArticleListItem[],
  { scope, search, sort }: QueryOptions,
): ArticleListItem[] {
  const needle = search.trim().toLowerCase();
  const inScope = SCOPE_PREDICATE[scope];
  const matches: ArticleListItem[] = [];

  for (const article of articles) {
    if (!inScope(article)) continue;
    if (needle && !`${article.title} ${article.snippet}`.toLowerCase().includes(needle)) {
      continue;
    }
    matches.push(article);
  }

  return matches.sort(SORT_COMPARATOR[sort]);
}

export const SORT_LABELS: Record<ArticleSort, string> = {
  updated: "Last edited",
  title: "Title",
  created: "Created",
};

export const SCOPE_LABELS: Record<ArticleScope, string> = {
  all: "All",
  mine: "Mine",
  shared: "Shared with me",
};
