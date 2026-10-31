import { z, ZodError } from "zod";
import { readJson } from "@/modules/articles/data/article-http";
import type { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { AppError } from "@/server/errors";

export type CollaborationRoute = "room-auth" | "sync";
type Dependencies = {
  origin: () => string;
  session: () => Promise<{ user: { id: string } } | null>;
  service: () => ReturnType<typeof collaborationService>;
  limit?: (actorId: string, route: CollaborationRoute) => Promise<void>;
};
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const failure = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers });
const roomRequest = z.object({ room: z.string().max(200) });

export function collaborationHttp(deps: Dependencies) {
  return async (request: Request, route: CollaborationRoute, id?: string): Promise<Response> => {
    try {
      if (request.method !== "POST")
        throw new AppError(405, "METHOD_NOT_ALLOWED", "Unsupported method.");
      if (
        request.headers.get("origin") !== deps.origin() ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new AppError(
          403,
          "INVALID_ORIGIN",
          "Open this article from your LiveDocs workspace.",
        );
      const session = await deps.session();
      if (!session)
        throw new AppError(401, "UNAUTHENTICATED", "Sign in with a verified account to continue.");
      await deps.limit?.(session.user.id, route);
      const service = deps.service();
      if (route === "sync")
        return Response.json(await service.sync(session.user.id, id), { headers });
      const { room } = roomRequest.parse(await readJson(request, 1024));
      const token = await service.authorize(session.user.id, room);
      return new Response(token.body, {
        status: token.status,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    } catch (error) {
      if (error instanceof ZodError)
        return failure(400, "INVALID_INPUT", "Check the request values.");
      if (error instanceof AppError) return failure(error.status, error.code, error.message);
      // The type name and status help diagnosis without echoing messages that could hold request
      // details. A 404 means the room isn't in this Liveblocks project: the database and
      // LIVEBLOCKS_SECRET_KEY belong to different environments (see docs/REALTIME_SETUP.md).
      const status = (error as { status?: unknown }).status;
      const name = error instanceof Error ? error.name : "unknown";
      const hint =
        status === 404
          ? "The room isn't in this Liveblocks project; use the key that matches DATABASE_URL."
          : "Check Liveblocks and database connectivity.";
      console.error(
        `Collaboration request failed (${name}${typeof status === "number" ? ` ${status}` : ""}). ${hint}`,
      );
      return failure(
        503,
        "SERVICE_UNAVAILABLE",
        "Live collaboration is temporarily unavailable. Try again.",
      );
    }
  };
}
