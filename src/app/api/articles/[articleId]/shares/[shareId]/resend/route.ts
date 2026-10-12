import { handleSharingRequest } from "@/modules/sharing/data/sharing-api";
export const dynamic = "force-dynamic";
async function handle(
  request: Request,
  context: { params: Promise<{ articleId: string; shareId: string }> },
) {
  const params = await context.params;
  return handleSharingRequest(request, "resend", params.articleId, params.shareId);
}
export const POST = handle;
