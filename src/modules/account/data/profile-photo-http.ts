import { ZodError } from "zod";
import { readJson } from "@/modules/articles/data/article-http";
import type { profilePhotoService } from "@/modules/account/data/profile-photo";
import { AppError } from "@/server/errors";

type Dependencies = {
  origin: () => string;
  session: () => Promise<{ user: { id: string } } | null>;
  service: () => ReturnType<typeof profilePhotoService>;
  limit?: (actorId: string, method: string) => Promise<void>;
};
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const failure = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers });

/**
 * `/api/account/photo`: POST signs an upload into your folder, PUT saves an uploaded photo,
 * DELETE removes it. Always the signed-in person's own photo; no ID is ever taken from a request.
 */
export function profilePhotoHttp(deps: Dependencies) {
  return async (request: Request): Promise<Response> => {
    try {
      if (!["POST", "PUT", "DELETE"].includes(request.method))
        throw new AppError(405, "METHOD_NOT_ALLOWED", "Unsupported method.");
      if (
        request.headers.get("origin") !== deps.origin() ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new AppError(403, "INVALID_ORIGIN", "Change your photo from LiveDocs settings.");
      const session = await deps.session();
      if (!session)
        throw new AppError(401, "UNAUTHENTICATED", "Sign in with a verified account to continue.");
      await deps.limit?.(session.user.id, request.method);
      const service = deps.service();
      if (request.method === "POST")
        return Response.json(service.createUpload(session.user.id), { status: 201, headers });
      if (request.method === "PUT")
        return Response.json(await service.save(session.user.id, await readJson(request, 4096)), {
          headers,
        });
      return Response.json(await service.remove(session.user.id), { headers });
    } catch (error) {
      if (error instanceof ZodError) return failure(400, "INVALID_INPUT", "Check the request.");
      if (error instanceof AppError) return failure(error.status, error.code, error.message);
      console.error(
        `Profile photo request failed (${error instanceof Error ? error.name : "unknown"}). Check database connectivity.`,
      );
      return failure(503, "SERVICE_UNAVAILABLE", "Profile photos are temporarily unavailable.");
    }
  };
}
