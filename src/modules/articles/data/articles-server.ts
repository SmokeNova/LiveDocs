import "server-only";
import { articleService } from "@/modules/articles/data/article-service";
import { getDb } from "@/server/db/client";

export function articlesFor(actorId: string) {
  return articleService(getDb(), actorId);
}
