import { handleArticleRequest } from "@/modules/articles/data/article-api";

export const runtime = "nodejs";
export function GET(request: Request) {
  return handleArticleRequest(request);
}
export function POST(request: Request) {
  return handleArticleRequest(request);
}
