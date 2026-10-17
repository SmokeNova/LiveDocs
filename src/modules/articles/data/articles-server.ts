import "server-only";
import { articleService } from "@/modules/articles/data/article-service";
import {
  collaboration,
  collaborationRooms,
} from "@/modules/collaboration/data/collaboration-server";
import { media } from "@/modules/media/data/media-server";
import { getDb } from "@/server/db/client";

export function articlesFor(actorId: string) {
  return articleService(getDb(), actorId, {
    // Both are best-effort and log their own failures; the article is already gone.
    afterDelete: async (id) => {
      await Promise.all([collaboration().removeRoom(id), media().removeArticleImages(id)]);
    },
    // Sent by the server, so clients never have to trust a title from another client.
    afterRename: async ({ id, title, documentMode }) => {
      if (documentMode === "collaborative")
        await collaborationRooms.announce(id, { type: "title", title });
    },
  });
}
