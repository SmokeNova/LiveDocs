import type { RoomEvent, RoomGateway } from "@/modules/collaboration/types";
import { roomIdFor } from "@/modules/collaboration/utils/presence";
import { AppError } from "@/server/errors";

/**
 * What sharing needs from collaboration. Grants in Postgres stay the source of truth; a room's
 * permissions are a copy that may be narrower than them, never wider.
 */
export function roomAccess(rooms: Pick<RoomGateway, "setAccess" | "disconnectAll" | "broadcast">) {
  return {
    /**
     * Narrows a member's room access, then reconnects the room so every open connection is
     * checked again. Callers run this before committing, so a failure leaves the grant unchanged.
     */
    async restrict(articleId: string, userId: string, access: "read" | null) {
      const roomId = roomIdFor(articleId);
      try {
        await rooms.setAccess(roomId, userId, access);
        await rooms.disconnectAll(roomId);
      } catch (error) {
        // Without a key nobody can get a token to enter, so there is nothing to narrow.
        if (error instanceof AppError && error.code === "REALTIME_NOT_CONFIGURED") return;
        throw error;
      }
    },
    /** Best effort: clients also poll their access, so a missed event only delays them. */
    async announce(articleId: string, event: RoomEvent) {
      try {
        await rooms.broadcast(roomIdFor(articleId), event);
      } catch {
        console.error("Could not notify a collaboration room. Clients catch up when they poll.");
      }
    },
  };
}

export type RoomAccessControl = ReturnType<typeof roomAccess>;
