import { handleArticleRequest } from "@/modules/articles/data/article-api";

export const runtime = "nodejs";
async function handle(request: Request, context: RouteContext<"/api/articles/[articleId]">) {
  const { articleId } = await context.params;
  return handleArticleRequest(request, articleId);
}
export { handle as GET, handle as PATCH, handle as DELETE };
