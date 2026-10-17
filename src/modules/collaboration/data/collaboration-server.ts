import "server-only";
import { after } from "next/server";
import { collaborationService } from "@/modules/collaboration/data/collaboration-service";
import { roomAccess } from "@/modules/collaboration/data/room-access";
import { media } from "@/modules/media/data/media-server";
import { getDb } from "@/server/db/client";
import { liveblocksGateway } from "@/server/liveblocks";

const sweepFailed = () =>
  console.error("Image cleanup after a snapshot failed; it retries on the next one.");

export function collaboration() {
  return collaborationService(getDb(), liveblocksGateway, {
    // The sync and download responses don't wait for image cleanup (which may call Cloudinary).
    afterSnapshot: async (id, content) => {
      const sweep = () => media().sweep(id, content).catch(sweepFailed);
      try {
        after(sweep);
      } catch {
        // Outside a request (scripts), there's no response to send first.
        await sweep();
      }
    },
  });
}

export const collaborationRooms = roomAccess(liveblocksGateway);
