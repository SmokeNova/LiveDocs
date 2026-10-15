import { ZodError } from "zod";
import { AppError } from "@/server/errors";
import { MAX_REQUEST_BYTES } from "@/modules/articles/constants";
import type { articleService } from "@/modules/articles/data/article-service";

type Service = ReturnType<typeof articleService>;
type Dependencies = {
  session: () => Promise<{ user: { id: string } } | null>;
  service: (actorId: string) => Service;
  origin: () => string;
};

export async function readJson(request: Request, maxBytes = MAX_REQUEST_BYTES) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new AppError(415, "CONTENT_TYPE", "Send this request as JSON.");
  if (Number(request.headers.get("content-length")) > maxBytes)
    throw new AppError(413, "REQUEST_TOO_LARGE", "This article is too large to save.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "INVALID_JSON", "Supply a JSON request body.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new AppError(413, "REQUEST_TOO_LARGE", "This article is too large to save.");
      }
      chunks.push(value);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    } catch {
      throw new AppError(400, "INVALID_JSON", "The request body is not valid JSON.");
    }
  } finally {
    reader.releaseLock();
  }
}

const response = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });

export function articleHttp(deps: Dependencies) {
  return async function handle(request: Request, id?: string): Promise<Response> {
    try {
      if (!["GET", "POST", "PATCH", "DELETE"].includes(request.method))
        return response(
          { error: { code: "METHOD_NOT_ALLOWED", message: "Unsupported method." } },
          405,
        );
      if (
        request.method !== "GET" &&
        (request.headers.get("origin") !== deps.origin() ||
          request.headers.get("sec-fetch-site") === "cross-site")
      )
        throw new AppError(
          403,
          "INVALID_ORIGIN",
          "This request must come from your LiveDocs workspace.",
        );
      const session = await deps.session();
      if (!session)
        throw new AppError(
          401,
          "UNAUTHENTICATED",
          "Your session expired. Sign in again to continue.",
        );
      const service = deps.service(session.user.id);
      if (request.method === "GET")
        return response(
          id
            ? await service.detail(id)
            : await service.list(Object.fromEntries(new URL(request.url).searchParams)),
        );
      if (request.method === "POST" && !id)
        return response(await service.create(await readJson(request)), 201);
      if (request.method === "PATCH" && id)
        return response(await service.update(id, await readJson(request)));
      if (request.method === "DELETE" && id) {
        await service.delete(id);
        return new Response(null, {
          status: 204,
          headers: { "Cache-Control": "private, no-store" },
        });
      }
      throw new AppError(405, "METHOD_NOT_ALLOWED", "Unsupported method.");
    } catch (error) {
      if (error instanceof ZodError)
        return response(
          {
            error: {
              code: "INVALID_INPUT",
              message: error.issues[0]?.message ?? "Check the request values.",
            },
          },
          400,
        );
      if (error instanceof AppError)
        return response({ error: { code: error.code, message: error.message } }, error.status);
      console.error("Article request failed. Check database connectivity.");
      return response(
        {
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Articles are temporarily unavailable. Please try again.",
          },
        },
        503,
      );
    }
  };
}
