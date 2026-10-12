import { handleSharingRequest } from "@/modules/sharing/data/sharing-api";
export const dynamic = "force-dynamic";
async function handle(request: Request, context: { params: Promise<{ articleId: string }> }) {
  const params = await context.params;
  return handleSharingRequest(request, "sharing", params.articleId);
}
export const GET = handle;
export const PATCH = handle;
