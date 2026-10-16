import "server-only";
import { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { getDb } from "@/server/db/client";
import { liveblocksGateway } from "@/server/liveblocks";

export function collaboration() {
  return collaborationService(getDb(), liveblocksGateway);
}
