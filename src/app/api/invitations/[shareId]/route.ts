import { handleSharingRequest } from "@/modules/sharing/data/sharing-api";
export const dynamic = "force-dynamic";
async function handle(request: Request, context: { params: Promise<{ shareId: string }> }) {
  const params = await context.params;
  return handleSharingRequest(request, "invitation", params.shareId);
}
export const GET = handle;
