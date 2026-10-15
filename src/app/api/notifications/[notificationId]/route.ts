import { handleSharingRequest } from "@/modules/sharing/data/sharing-api";
export const dynamic = "force-dynamic";
async function handle(request: Request, context: { params: Promise<{ notificationId: string }> }) {
  const params = await context.params;
  return handleSharingRequest(request, "notification", params.notificationId);
}
export const PATCH = handle;
