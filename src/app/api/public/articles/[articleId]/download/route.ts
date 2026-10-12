import { handleSharingRequest } from "@/modules/sharing/data/sharing-api";
export const dynamic = "force-dynamic";
async function handle(request: Request, context: { params: Promise<{ articleId: string }> }) {
const params = await context.params;
return handleSharingRequest(request, "public-download", params.articleId);
}
export const GET = handle;
