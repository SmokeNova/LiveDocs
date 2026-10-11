import type { ArticleScope, ArticleSort } from "../types";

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
