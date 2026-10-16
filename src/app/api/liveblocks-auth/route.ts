import { handleCollaborationRequest } from "@/modules/collaboration/data/collaboration-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  return handleCollaborationRequest(request, "room-auth");
}
