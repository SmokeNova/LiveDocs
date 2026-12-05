import "server-only";
import { RealtimeAdmin } from "@realtime/node";
import type { RoomGateway } from "@/modules/collaboration/types";
import { AppError } from "@/server/errors";

let admin: RealtimeAdmin | undefined;

// Several calls run while an article row is locked, so a slow server must not hold it for long.
const TIMEOUT_MS = 5_000;

function realtime(): RealtimeAdmin {
  const url = process.env.REALTIME_SERVER_URL?.trim();
  const secret = process.env.REALTIME_SECRET_KEY?.trim();
  if (!url || !secret?.startsWith("sk_"))
    throw new AppError(503, "REALTIME_NOT_CONFIGURED", "Live collaboration is not configured.");
  return (admin ??= new RealtimeAdmin({ url, secret, timeoutMs: TIMEOUT_MS }));
}

/** The workspace's room operations, carried out by the self-hosted realtime server. */
export const realtimeGateway: RoomGateway = {
  async ensureRoom(id) {
    // Private by default: only members we grant access to can enter.
    await realtime().ensureRoom(id);
  },
  readDocument: (id) => realtime().getDocument(id),
  writeDocument: (id, update) => realtime().updateDocument(id, update),
  setAccess: (id, userId, access) => realtime().setUserAccess(id, userId, access),
  async identify(userId, info) {
    // Signed locally. The token names the person; the room's grants decide what they can do.
    const token = realtime().createToken(userId, { info });
    return { status: 200, body: JSON.stringify({ token }) };
  },
  async disconnectAll(id) {
    await realtime().disconnect(id);
  },
  async broadcast(id, event) {
    await realtime().broadcastEvent(id, event);
  },
  deleteRoom: (id) => realtime().deleteRoom(id),
};
