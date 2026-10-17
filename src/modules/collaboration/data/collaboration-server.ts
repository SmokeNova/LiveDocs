import "server-only";
import { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { roomAccess } from "@/modules/collaboration/data/room-access";
import { media } from "@/modules/media/data/media-server";
import { getDb } from "@/server/db/client";
import { liveblocksGateway } from "@/server/liveblocks";

export function collaboration() {
  return collaborationService(getDb(), liveblocksGateway, {
    afterSnapshot: (id, content) => media().sweep(id, content),
  });
}

export const collaborationRooms = roomAccess(liveblocksGateway);
