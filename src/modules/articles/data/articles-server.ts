import "server-only";
import { articleService } from "@/modules/articles/data/article-service";
import { collaboration } from "@/modules/collaboration/data/collaboration-server";
import { getDb } from "@/server/db/client";

export function articlesFor(actorId: string) {
  return articleService(getDb(), actorId, { afterDelete: (id) => collaboration().removeRoom(id) });
}
