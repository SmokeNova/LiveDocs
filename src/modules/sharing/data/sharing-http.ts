import { ZodError } from "zod";
import { AppError } from "@/server/errors";
import { readJson } from "@/modules/articles/data/article-http";
import type { sharingService } from "@/modules/sharing/data/sharing-service";
import type { notificationService } from "@/modules/notifications/data/notification-service";
import type { articleReaderService } from "@/modules/articles/data/article-reader-service";
import type { ArticleAccess } from "@/modules/sharing/types";

type Dependencies = {
  origin: () => string;
  session: () => Promise<{ user: { id: string } } | null>;
  sharing: (actorId: string) => ReturnType<typeof sharingService>;
  notifications: (actorId: string) => ReturnType<typeof notificationService>;
  reader: (actorId: string | null, publicOnly: boolean) => ReturnType<typeof articleReaderService>;
  access: (actorId: string, id: string) => Promise<ArticleAccess>;
  limit?: (actorId: string, route: SharingRoute) => Promise<void>;
};
export type SharingRoute =
  | "sharing"
  | "shares"
  | "share"
  | "resend"
  | "access"
  | "notifications"
  | "notification"
  | "public"
  | "download"
  | "public-download";
export const sharingResponse = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      Vary: "Cookie",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
export function sharingHttp(deps: Dependencies) {
  return async (
    request: Request,
    route: SharingRoute,
    id?: string,
    shareId?: string,
  ): Promise<Response> => {
    try {
      const methods: Record<SharingRoute, string[]> = {
        sharing: ["GET", "PATCH"],
        shares: ["POST"],
        share: ["PATCH", "DELETE"],
        resend: ["POST"],
        access: ["GET"],
        notifications: ["GET", "PATCH"],
        notification: ["PATCH"],
        public: ["GET"],
        download: ["GET"],
        "public-download": ["GET"],
      };
      if (!methods[route].includes(request.method))
        throw new AppError(405, "METHOD_NOT_ALLOWED", "Unsupported method.");
      if (
        request.method !== "GET" &&
        (request.headers.get("origin") !== deps.origin() ||
          request.headers.get("sec-fetch-site") === "cross-site")
      )
        throw new AppError(
          403,
          "INVALID_ORIGIN",
          "Use your LiveDocs workspace to make this change.",
        );
      if (route === "public") return sharingResponse(await deps.reader(null, true).read(id));
      const format = () => new URL(request.url).searchParams.get("format");
      if (route === "public-download") return await deps.reader(null, true).download(id, format());
      const session = await deps.session();
      if (!session)
        throw new AppError(401, "UNAUTHENTICATED", "Sign in with a verified account to continue.");
      const actor = session.user.id;
      await deps.limit?.(actor, route);
      const service = deps.sharing(actor);
      if (route === "download") return await deps.reader(actor, false).download(id, format());
      if (route === "access") return sharingResponse(await deps.access(actor, id!));
      if (route === "notifications" && request.method === "PATCH")
        return sharingResponse({ updated: await deps.notifications(actor).markAllRead() });
      if (route === "notifications")
        return sharingResponse(
          await deps.notifications(actor).list(new URL(request.url).searchParams.get("page") ?? 1),
        );
      if (route === "notification") {
        await deps.notifications(actor).markRead(id);
        return sharingResponse({ ok: true });
      }
      if (route === "sharing" && request.method === "GET")
        return sharingResponse(await service.state(id));
      const input = await readJson(request, 8192);
      if (route === "sharing") await service.policy(id, input);
      else if (route === "share" && request.method === "DELETE")
        await service.revoke(id, shareId, input);
      else if (route === "shares") await service.invite(id, input);
      else if (route === "resend") await service.resend(id, shareId, input);
      else await service.changeRole(id, shareId, input);
      return sharingResponse(await service.state(id));
    } catch (error) {
      if (error instanceof ZodError)
        return sharingResponse(
          {
            error: {
              code: "INVALID_INPUT",
              message: error.issues[0]?.message ?? "Check the request values.",
            },
          },
          400,
        );
      if (error instanceof AppError)
        return sharingResponse(
          { error: { code: error.code, message: error.message } },
          error.status,
        );
      console.error("Sharing request failed. Check database connectivity.");
      return sharingResponse(
        {
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Sharing is temporarily unavailable. Try again.",
          },
        },
        503,
      );
    }
  };
}
