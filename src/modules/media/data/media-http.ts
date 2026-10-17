import { ZodError } from "zod";
import type { mediaService } from "@/modules/media/data/media-service";
import { AppError } from "@/server/errors";

type Dependencies = {
  origin: () => string;
  session: () => Promise<{ user: { id: string } } | null>;
  service: () => ReturnType<typeof mediaService>;
  limit?: (actorId: string) => Promise<void>;
};
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const failure = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers });

/** `POST /api/articles/:id/images` → a signed, single-use Cloudinary upload for that article. */
export function mediaHttp(deps: Dependencies) {
  return async (request: Request, id?: string): Promise<Response> => {
    try {
      if (request.method !== "POST")
        throw new AppError(405, "METHOD_NOT_ALLOWED", "Unsupported method.");
      if (
        request.headers.get("origin") !== deps.origin() ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new AppError(403, "INVALID_ORIGIN", "Upload images from your LiveDocs workspace.");
      const session = await deps.session();
      if (!session)
        throw new AppError(401, "UNAUTHENTICATED", "Sign in with a verified account to continue.");
      await deps.limit?.(session.user.id);
      return Response.json(await deps.service().createUpload(session.user.id, id), {
        status: 201,
        headers,
      });
    } catch (error) {
      if (error instanceof ZodError) return failure(400, "INVALID_INPUT", "Check the request.");
      if (error instanceof AppError) return failure(error.status, error.code, error.message);
      console.error(
        `Image upload request failed (${error instanceof Error ? error.name : "unknown"}). Check database connectivity.`,
      );
      return failure(503, "SERVICE_UNAVAILABLE", "Image uploads are temporarily unavailable.");
    }
  };
}
