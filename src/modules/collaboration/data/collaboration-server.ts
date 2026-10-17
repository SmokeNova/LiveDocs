import "server-only";
import { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { roomAccess } from "@/modules/collaboration/data/room-access";
import { getDb } from "@/server/db/client";
import { liveblocksGateway } from "@/server/liveblocks";

export function collaboration() {
  return collaborationService(getDb(), liveblocksGateway);
}

export const collaborationRooms = roomAccess(liveblocksGateway);
