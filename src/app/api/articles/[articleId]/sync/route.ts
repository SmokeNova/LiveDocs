import { handleCollaborationRequest } from "@/modules/collaboration/data/collaboration-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(
  request: Request,
  context: RouteContext<"/api/articles/[articleId]/sync">,
) {
  const { articleId } = await context.params;
  return handleCollaborationRequest(request, "sync", articleId);
}
