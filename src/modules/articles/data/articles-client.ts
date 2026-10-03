import type { ArticleDetail, ArticleList, ArticleListOptions } from "@/modules/articles/types";

export class ArticleRequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function articleRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new ArticleRequestError(
      response.status,
      result?.error?.message ?? "Connection interrupted. Please try again.",
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export function fetchArticles(options: ArticleListOptions, signal?: AbortSignal) {
  const params = new URLSearchParams(
    Object.entries(options).map(([key, value]) => [key, String(value)]),
  );
  return articleRequest<ArticleList>(`/api/articles?${params}`, { signal });
}
export function createArticle() {
  return articleRequest<ArticleDetail>("/api/articles", { method: "POST", body: "{}" });
}
