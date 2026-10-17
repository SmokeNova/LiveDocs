import { handleImageUploadRequest } from "@/modules/media/data/media-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(
  request: Request,
  context: RouteContext<"/api/articles/[articleId]/images">,
) {
  const { articleId } = await context.params;
  return handleImageUploadRequest(request, articleId);
}
