import "server-only";
import { Liveblocks, LiveblocksError, type RoomPermission } from "@liveblocks/node";
import { z } from "zod";
import type { RoomAccess, RoomGateway } from "@/modules/collaboration/types";
import { AppError } from "@/server/errors";

let client: Liveblocks | undefined;
// Several calls run while an article row is locked, so a slow API must not hold it for long.
const TIMEOUT_MS = 5_000;
const timeout = () => ({ signal: AbortSignal.timeout(TIMEOUT_MS) });
// Viewers can't change the document even with a modified client; Liveblocks enforces it.
const PERMISSIONS: Record<RoomAccess, RoomPermission> = {
  write: ["*:write"],
  read: ["*:read", "room:presence:write"],
};

function liveblocks() {
  const secret = z.string().trim().startsWith("sk_").safeParse(process.env.LIVEBLOCKS_SECRET_KEY);
  // Never echo the configured value in diagnostics.
  if (!secret.success)
    throw new AppError(
      503,
      "REALTIME_NOT_CONFIGURED",
      "Live collaboration is not configured. See docs/REALTIME_SETUP.md.",
    );
  return (client ??= new Liveblocks({ secret: secret.data }));
}

export const liveblocksGateway: RoomGateway = {
  async ensureRoom(roomId) {
    // Private by default: only members we add to the room's permissions can enter.
    await liveblocks().getOrCreateRoom(roomId, { defaultAccesses: [] }, timeout());
  },
  async readDocument(roomId) {
    return new Uint8Array(await liveblocks().getYjsDocumentAsBinaryUpdate(roomId, {}, timeout()));
  },
  async writeDocument(roomId, update) {
    await liveblocks().sendYjsBinaryUpdate(roomId, update, {}, timeout());
  },
  async setAccess(roomId, userId, access) {
    const permissions = access === null ? null : PERMISSIONS[access];
    await liveblocks().updateRoom(roomId, { usersAccesses: { [userId]: permissions } }, timeout());
  },
  async identify(userId, info) {
    const { status, body } = await liveblocks().identifyUser(userId, { userInfo: info });
    return { status, body };
  },
  async disconnectAll(roomId) {
    // We use Yjs only, so the room's Storage is empty; deleting it reconnects every client and
    // leaves the Yjs document untouched (verified against Liveblocks on 17 October 2026).
    await liveblocks().deleteStorageDocument(roomId, timeout());
  },
  async broadcast(roomId, event) {
    await liveblocks().broadcastEvent(roomId, event, timeout());
  },
  async deleteRoom(roomId) {
    try {
      await liveblocks().deleteRoom(roomId, timeout());
    } catch (error) {
      if (!(error instanceof LiveblocksError && error.status === 404)) throw error;
    }
  },
};
