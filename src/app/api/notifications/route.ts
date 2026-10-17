import { handleSharingRequest } from "@/modules/sharing/data/sharing-api";
export const dynamic = "force-dynamic";
async function handle(request: Request) {
  return handleSharingRequest(request, "notifications");
}
export const GET = handle;
export const PATCH = handle;
